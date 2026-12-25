"""Coordinator for an immutable original and revision-specific review."""
from contextlib import ExitStack, contextmanager
import fcntl
from fractions import Fraction
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess
from tempfile import TemporaryDirectory

import click

from dell_worker import WORKER_IDENTITY_ERROR, checked_path, digest
from media import (captions, checked, encode_args, export_timeline, probe_args, run, source_clock,
                   timecode, transcript, validate, verify_export)
from proposals import REASONS, audio_silences, candidates


HERE = Path(__file__).resolve().parent
REV = re.compile(r'v[1-9][0-9]*\Z', re.ASCII)


def read_json(path):
    return checked_path(path, path.parent).read_text(encoding='utf-8')


def load(path):
    return json.loads(read_json(path))


def write_json(path, doc):
    path.write_text(json.dumps(doc, ensure_ascii=False, indent=2, allow_nan=False) + '\n', encoding='utf-8')


def inside(parent, name):
    if Path(name).name != name or name in ('', '.', '..'):
        raise ValueError('Nombre de archivo inválido.')
    return checked_path(name, parent)


@contextmanager
def locked(path):
    with checked_path(path, path.parent).open('a') as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise ValueError('Ya hay una operación en curso. Inténtalo al terminar.') from None
        yield


def memory():
    with open('/proc/meminfo', encoding='ascii') as f:
        available = next(int(line.split()[1]) for line in f if line.startswith('MemAvailable:'))
    if available < 2500*1024:
        raise ValueError('La VM necesita 2500 MiB de memoria disponible.')


def validate_download_path(path):
    if '\\' in path and any(c in path for c in '*?['):
        raise ValueError('No se puede descargar una ruta con una barra invertida y un comodín (*, ? o [). '
                         'Cambia el nombre del archivo o cópialo primero al equipo local.')


class WorkerOffline(ValueError):
    pass


class Worker:
    def __init__(self, config, job):
        self.host = config['worker_ssh_host']
        self.ssh = config['worker_ssh']
        self.hostname = config['worker_hostname']
        self.data = {'root': config['worker_job_root'], 'job': job, 'hostname': self.hostname}
        self.worker = (HERE / 'dell_worker.py').read_text(encoding='utf-8')

    def command(self, cmd, timeout):
        user, _, host = self.host.rpartition('@')
        # Use the same destination arguments as rsync's remote shell.
        return run([*self.ssh, *(['-l', user] if user else []), host, cmd], timeout=timeout)

    def identify(self):
        try:
            p = self.command('hostname', timeout=20)
        except subprocess.TimeoutExpired:
            raise WorkerOffline('El worker no está disponible.') from None
        if p.returncode == 255:
            error = p.stderr.lower()
            if any(s in error for s in ('host key', 'identification has changed', 'permission denied', 'bad configuration')):
                raise ValueError('No se pudo verificar o autenticar la conexión SSH con el worker.')
            raise WorkerOffline('El worker no está disponible.')
        if checked(p).strip() != self.hostname:
            raise ValueError(WORKER_IDENTITY_ERROR)

    def call(self, action, timeout=120, **kwargs):
        payload = json.dumps({**self.data, **kwargs})
        cmd = shlex.join(['python3', '-B', '-c', self.worker, action, payload])
        return json.loads(checked(self.command(cmd, timeout=timeout)))

    def transfer(self, local, remote, *, upload=False):
        # rsync splits --rsh itself: double embedded quotes, not shell escapes.
        shell = ' '.join('"' + arg.replace('"', '""') + '"' for arg in self.ssh)
        args = ['rsync', '--protect-args', '-e', shell]
        path = str(remote)
        if not upload:
            validate_download_path(path)
            # Protected arguments bypass the shell, but the remote sender still globs.
            path = re.sub(r'([*?\[])', r'\\\1', path)
        operand = f'{self.host}:{path}'
        src, dest = (local, operand) if upload else (operand, local)
        checked(run([*args, '--', src, dest], timeout=1800))

    @contextmanager
    def staging(self, source, meta):
        job, work = map(Path, self.call('prepare'))
        try:
            validate_download_path(str(work))
            args = {'file': source.name, 'sha256': meta['sha256']}
            if not self.call('cached', timeout=600, **args):
                self.transfer(source, work / 'transfer', upload=True)
                self.call('stage', timeout=600, work=str(work), **args)
            yield job / 'inbox' / source.name, work
        except Exception:
            # An interrupted SSH operation may still be using this scratch directory.
            raise
        else:
            self.call('clean', work=str(work))


class Job:
    def __init__(self, config, slug):
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9-]{0,62}', slug, re.ASCII):
            raise ValueError('Usa un identificador de hasta 63 letras ASCII, números o guiones.')
        root = checked_path(config['job_root'], Path.cwd())
        self.root, self.path = root, inside(root, slug)
        self.work = inside(self.path, 'work')
        self.review = inside(self.path, 'review')
        self.originals = inside(self.path, 'originals')
        self.deliverables = inside(self.path, 'deliverables')
        self.config, self.slug, self.worker = config, slug, Worker(config, slug)

    def ingest(self, source, from_worker):
        if source.startswith(('dell:', 'worker:')):
            raise ValueError('Para un archivo del worker, usa ingest TRABAJO RUTA --from-worker (sin prefijo).')
        if self.originals.exists():
            raise ValueError('El trabajo ya tiene un original.')
        suffix = Path(source).suffix.lower()
        if suffix not in ('.mp4', '.mov', '.mkv', '.m4v', '.webm'):
            raise ValueError('Usa un archivo MP4, MOV, MKV, M4V o WebM.')
        if from_worker:
            self.worker.identify()
            remote, expected = self.worker.call('source', timeout=600, path=source)
        else:
            local = checked_path(source, Path.cwd())
            if not local.is_file():
                raise ValueError('El archivo de origen no existe en la VM.')
            expected = digest(local)
        with TemporaryDirectory(prefix='.ingest-', dir=self.path) as tmp:
            folder = Path(tmp) / 'originals'
            folder.mkdir()
            name = 'source' + suffix
            path = folder / name
            if from_worker:
                self.worker.transfer(path, remote)
                _, after = self.worker.call('source', timeout=600, path=source)
            else:
                shutil.copyfile(local, path)
                after = digest(local)
            if digest(path) != expected or after != expected:
                raise ValueError('El origen cambió durante la ingesta o la copia no coincide.')
            memory()
            with locked(self.root / '.heavy.lock'):
                meta = source_clock(path, self.config['vm_ffprobe'])
            write_json(folder / 'source.json', {**meta, 'filename': name, 'sha256': expected})
            path.chmod(0o400)
            (folder / 'source.json').chmod(0o400)
            folder.rename(self.originals)
        return {'original': str(self.originals / name), 'sha256': expected, **meta}

    def original(self):
        if not self.originals.is_dir():
            raise ValueError('Falta el original. Ejecuta ingest primero.')
        meta = load(self.originals / 'source.json')
        path = inside(self.originals, meta['filename'])
        if not path.is_file() or digest(path) != meta['sha256']:
            raise ValueError('El original no coincide con su SHA-256.')
        return path, meta

    def transcribe(self, source, meta, language):
        try:
            self.worker.identify()
        except WorkerOffline:
            raise ValueError('El worker no está disponible. Vuelve a ejecutar transcribe cuando esté disponible.') from None
        memory()
        target = inside(self.work, 'transcript')
        if target.exists():
            raise ValueError('Ya hay una transcripción para este trabajo.')
        flags = self.config['worker_whisperx_flags']
        if not meta['audio']:
            raise ValueError('El original no tiene audio para transcribir.')
        with (locked(self.root / '.heavy.lock'),
              TemporaryDirectory(prefix='video-cut-', dir=os.environ.get('TMPDIR', '/var/tmp')) as tmp,
              self.worker.staging(source, meta) as (remote, work)):
            temp = Path(tmp)
            args = [*self.config['worker_whisperx'], str(remote), *flags, '--language', language,
                    '--output_format', 'all', '--output_dir', str(work)]
            self.worker.call('whisper', timeout=700, work=str(work), file=source.name, sha256=meta['sha256'],
                           args=args, ffmpeg=self.config['worker_ffmpeg'], **{'remote_timeout': 600})
            for suffix in ('.json', '.srt'):
                self.worker.transfer(temp / ('transcript' + suffix), work / ('source' + suffix))
            transcript(temp / 'transcript.json', meta)
            self.original()
            self.work.mkdir(exist_ok=True)
            with TemporaryDirectory(prefix='.transcript-', dir=self.work) as scratch:
                bundle = Path(scratch) / 'transcript'
                shutil.copytree(temp, bundle)
                for artifact in bundle.iterdir():
                    artifact.chmod(0o400)
                bundle.rename(target)
        return {'transcript': str(target / 'transcript.json'), 'srt': str(target / 'transcript.srt'), 'language': language}

    def timed_words(self, meta):
        folder = inside(self.work, 'transcript')
        path = inside(folder, 'transcript.json')
        if not path.is_file():
            raise ValueError('Falta la transcripción. Ejecuta transcribe primero.')
        return transcript(path, meta), digest(path)

    def revisions(self):
        return sorted((p.name for p in self.review.iterdir() if REV.fullmatch(p.name)), key=lambda n: int(n[1:])) \
            if self.review.exists() else []

    def revision(self, name):
        if not REV.fullmatch(name):
            raise ValueError('Escribe una revisión como v1 o v2.')
        folder = inside(self.review, name)
        path = inside(folder, 'revision.json')
        if not path.is_file():
            raise ValueError(f'No existe {name}.')
        return folder, path

    def proposal(self, source, meta, apply, refresh):
        words, transcript_sha = self.timed_words(meta)
        draft = inside(self.work, 'cuts.json')
        if apply:
            if not draft.is_file():
                raise ValueError('Falta la propuesta. Ejecuta propose primero.')
            data = load(draft)
            cuts = data['cuts']
            if data['source_sha256'] != meta['sha256'] or data['transcript_sha256'] != transcript_sha:
                raise ValueError('La propuesta corresponde a otro original o transcripción.')
        else:
            if draft.exists() and not refresh:
                raise ValueError('Ya hay una propuesta. Edita cuts.json y ejecuta propose --apply.')
            memory()
            rate = Fraction(meta['rate'])
            duration = meta['frames']/rate
            with locked(self.root / '.heavy.lock'):
                silences = audio_silences(source, duration, self.config['vm_ffmpeg']) if meta['audio'] else []
            self.original()
            cuts = candidates(words, silences, duration, rate, self.config)
        return self.save_revision(meta, transcript_sha, cuts)

    def save_revision(self, meta, transcript_sha, cuts):
        keep = validate(cuts, meta)
        versions = self.revisions()
        version = 'v' + str(int(versions[-1][1:]) + 1 if versions else 1)
        self.work.mkdir(exist_ok=True)
        self.review.mkdir(exist_ok=True)
        doc = {'version': version, 'source_sha256': meta['sha256'], 'transcript_sha256': transcript_sha, 'cuts': cuts}
        target = inside(self.review, version)
        with TemporaryDirectory(prefix='.revision-', dir=self.path) as tmp:
            temp = Path(tmp)
            bundle = temp / 'review'
            bundle.mkdir()
            write_json(bundle / 'revision.json', doc)
            write_json(bundle / 'keep.json', {'source_sha256': meta['sha256'], 'rate': meta['rate'], 'keep_frames': keep})
            lines = [f'{version}: cortes propuestos (revisa las pausas con imagen)']
            for c in cuts:
                reason = ' '.join(str(c.get('reason') or REASONS[c['kind']]).split())
                words = ' '.join(str(c.get('words', '')).split())
                detail = f' «{words}»' if words else ' (sin palabras)' if c.get('words') == '' else ''
                lines.append(f'Corte {c["id"]}: {timecode(c["start"])} a {timecode(c["end"])}: {reason}{detail}.')
            if not cuts:
                lines.append('Sin cortes.')
            lines.append(f'Responde «Approve {version}» o «Restore cut 3» (usa el número del corte).')
            (bundle / 'cortes.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
            for file in bundle.iterdir():
                file.chmod(0o400)
            draft = inside(self.work, 'cuts.json')
            write_json(temp / 'cuts.json', doc)
            bundle.rename(target)
            (temp / 'cuts.json').replace(draft)
        return {'revision': version, 'cuts': str(draft), 'list': str(target / 'cortes.txt'), 'keep': str(target / 'keep.json')}

    def binding(self, meta, name, path):
        return {'revision': name, 'source_sha256': meta['sha256'], 'revision_sha256': digest(path)}

    def applicable(self, path, meta, name):
        doc = load(path)
        if (doc['version'], doc['source_sha256']) != (name, meta['sha256']):
            raise ValueError('La revisión no corresponde al original.')
        words, transcript_sha = self.timed_words(meta)
        if doc['transcript_sha256'] != transcript_sha:
            raise ValueError('La transcripción no coincide con la revisión.')
        return doc, words, validate(doc['cuts'], meta)

    def restore(self, meta, number):
        versions = self.revisions()
        if not versions:
            raise ValueError('Falta una propuesta. Ejecuta propose primero.')
        name = versions[-1]
        _, path = self.revision(name)
        doc, _, _ = self.applicable(path, meta, name)
        cuts = [c for c in doc['cuts'] if c['id'] != number]
        if len(cuts) == len(doc['cuts']):
            raise ValueError(f'No existe el corte {number} en {name}.')
        return self.save_revision(meta, doc['transcript_sha256'], cuts)

    def approve(self, meta, name):
        folder, path = self.revision(name)
        self.applicable(path, meta, name)
        binding = self.binding(meta, name, path)
        preview = inside(folder, 'preview')
        manifest = inside(preview, 'binding.json')
        if not manifest.is_file():
            raise ValueError(f'Primero genera la vista previa de {name}.')
        if load(manifest) != binding or not inside(preview, 'video.mp4').is_file():
            raise ValueError(f'La vista previa de {name} no coincide con la revisión.')
        approval = inside(folder, 'approval.json')
        if approval.is_file():
            if load(approval) != binding:
                raise ValueError(f'La aprobación guardada no coincide con {name}.')
        else:
            with TemporaryDirectory(prefix='.approval-', dir=folder) as temp:
                staged = Path(temp) / 'approval.json'
                write_json(staged, binding)
                staged.chmod(0o400)
                staged.rename(approval)
        return binding

    def export(self, source, meta, name, preview):
        folder, path = self.revision(name)
        binding = self.binding(meta, name, path)
        if not preview:
            approval = inside(folder, 'approval.json')
            if not approval.is_file() or load(approval) != binding:
                raise ValueError(f'{name} no tiene una aprobación válida.')
        _, words, keep = self.applicable(path, meta, name)
        parent = folder if preview else self.deliverables
        target = inside(parent, 'preview' if preview else name)
        if target.exists():
            raise ValueError(f'Ya existe una salida para {name}: {target}')
        memory()
        with locked(self.root / '.heavy.lock'), TemporaryDirectory(prefix='video-cut-', dir=os.environ.get('TMPDIR', '/var/tmp')) as scratch:
            temp = Path(scratch)
            subs = captions(words, keep, Fraction(meta['rate']))
            cap = temp / 'captions.srt'
            cap.write_text(subs, encoding='utf-8')
            out = temp / 'video.mp4'
            try:
                self.worker.identify()
            except WorkerOffline:
                host = 'VM'
                encoder = self.config['vm_encoder']
                # Separate attempts so a failed NVENC file cannot be mistaken for an output.
                with TemporaryDirectory(prefix='encode-', dir=temp) as attempt:
                    intermediate = Path(attempt) / 'video.mp4'
                    p = run(encode_args(self.config['vm_ffmpeg'], source, intermediate, keep, meta, encoder, preview, cap if subs else None),
                            cwd=temp, timeout=1800, stdin=subprocess.DEVNULL)
                    if p.returncode and encoder == 'h264_nvenc':
                        encoder = 'libx264'
                        checked(run(encode_args(self.config['vm_ffmpeg'], source, out, keep, meta, encoder, preview, cap if subs else None),
                                    cwd=temp, timeout=1800, stdin=subprocess.DEVNULL))
                    else:
                        checked(p)
                        intermediate.rename(out)
            else:
                host, encoder = 'worker', self.config['worker_encoder']
                with self.worker.staging(source, meta) as (remote, work):
                    if preview and subs:
                        self.worker.transfer(cap, work / 'captions.srt', upload=True)
                    args = encode_args(self.config['worker_ffmpeg'], remote, work / 'video.mp4', keep, meta,
                                       encoder, preview, work / 'captions.srt' if subs else None)
                    probe = probe_args(self.config['worker_ffprobe'], work / 'video.mp4')
                    doc = self.worker.call('encode', timeout=1900, work=str(work), file=source.name, sha256=meta['sha256'],
                                         args=args, probe=probe, remote_timeout=1800)
                    verify_export(doc, meta, keep, preview)
                    self.worker.transfer(out, work / 'video.mp4')
            verify_export(json.loads(checked(run(probe_args(self.config['vm_ffprobe'], out)))), meta, keep, preview)
            self.original()
            if self.binding(meta, name, path) != binding:
                raise ValueError('La revisión cambió durante el proceso.')
            if not preview:
                export_timeline(temp / 'timeline.otio', source, keep, meta)
                write_json(temp / 'keep.json', {'source_sha256': meta['sha256'], 'rate': meta['rate'], 'keep_frames': keep})
            write_json(temp / 'binding.json', binding)
            parent.mkdir(exist_ok=True)
            with TemporaryDirectory(prefix='.export-', dir=parent) as staging:
                bundle = Path(staging) / 'export'
                bundle.mkdir()
                for file in temp.iterdir():
                    if file.is_file():
                        shutil.copyfile(file, bundle / file.name)
                bundle.rename(target)
        result = {'revision': name, 'host': host, 'encoder': encoder, 'video': str(target / out.name),
                  'captions': str(target / cap.name)}
        if not preview:
            result.update(timeline=str(target / 'timeline.otio'), keep=str(target / 'keep.json'))
        return result


def execute(ctx, slug, action, **kwargs):
    try:
        job = Job(ctx.obj['config'], slug)
        with ExitStack() as stack:
            if action == 'ingest':
                if kwargs['from_worker']:
                    validate_download_path(kwargs['source'])
                job.path.mkdir(parents=True, exist_ok=True)
            elif not job.path.exists():
                raise ValueError('Falta el original. Ejecuta ingest primero.')
            stack.enter_context(locked(job.path / '.job.lock'))
            if action == 'ingest':
                result = job.ingest(**kwargs)
            else:
                source, meta = job.original()
                if action in ('transcribe', 'export', 'proposal'):
                    result = getattr(job, action)(source, meta, **kwargs)
                else:
                    result = getattr(job, action)(meta, **kwargs)
    except (OSError, ValueError, TypeError, KeyError, StopIteration, ImportError, subprocess.SubprocessError) as error:
        detail = error.args[0] if error.args else type(error).__name__
        raise click.ClickException(str(detail)) from None
    if ctx.obj['json']:
        click.echo(json.dumps(result, ensure_ascii=False))
    elif 'list' in result:
        click.echo(Path(result['list']).read_text(encoding='utf-8'), nl=False)
        click.echo(f'Propuesta editable: {result["cuts"]}')
    else:
        if action == 'approve':
            click.echo(f'{result["revision"]} aprobada para render; no se publica nada.')
        for name, value in result.items():
            click.echo(f'{name}: {value}')


@click.group(context_settings={'help_option_names': ['-h', '--help']})
@click.option('--config', type=click.Path(dir_okay=False, exists=True, path_type=Path), help='Configuración JSON del equipo (véase config.example.json).')
@click.option('--json', 'json_output', is_flag=True, help='Devuelve el resultado en JSON.')
@click.pass_context
def cli(ctx, config, json_output):
    """Edita una toma local. Revisa el borrador antes de decir «Approve v1»."""
    os.umask(0o077)
    os.environ.setdefault('TMPDIR', '/var/tmp')
    try:
        values = load(HERE / 'config.json')
        if not config:
            raise ValueError('Indica --config ARCHIVO; usa config.example.json como plantilla.')
        overrides = load(config.absolute())
        if not isinstance(overrides, dict):
            raise ValueError('La configuración debe ser un objeto JSON.')
        values.update(overrides)
        commands = ('worker_ssh', 'worker_ffmpeg', 'worker_ffprobe', 'worker_whisperx',
                    'worker_whisperx_flags', 'vm_ffmpeg', 'vm_ffprobe')
        encoders = ('vm_encoder', 'worker_encoder')
        keys = ('worker_hostname', 'job_root', 'worker_job_root', 'worker_ssh_host',
                *commands, *encoders, 'join_gap_seconds')
        for key in keys:
            if values.get(key) is None:
                raise ValueError(f'Falta configurar {key}.')
        for key in values:
            if key not in keys:
                raise ValueError(f'Clave de configuración desconocida: {key}.')
        if not isinstance(values['worker_hostname'], str) or not re.fullmatch(
                r'[A-Za-z0-9][A-Za-z0-9.-]*', values['worker_hostname']):
            raise ValueError('worker_hostname debe ser un hostname sin espacios.')
        for key in ('job_root', 'worker_job_root'):
            path = values[key]
            if not isinstance(path, str) or not path.strip() or '\x00' in path:
                raise ValueError(f'{key} debe ser una ruta no vacía.')
            if path.startswith('~') or '..' in Path(path).parts:
                raise ValueError(f'{key} no admite rutas que empiecen con «~» ni componentes «..».')
        if not isinstance(values['worker_ssh_host'], str) or not re.fullmatch(
                r'(?:[A-Za-z0-9_][A-Za-z0-9_.-]*@)?[A-Za-z0-9][A-Za-z0-9._-]*', values['worker_ssh_host']):
            raise ValueError('worker_ssh_host debe ser un destino SSH sin ruta ni puerto.')
        for key in commands:
            args = values[key]
            if not isinstance(args, list) or not all(isinstance(x, str) and x and '\x00' not in x for x in args):
                raise ValueError(f'{key} debe ser una lista de argumentos de texto.')
            if not args and key != 'worker_whisperx_flags':
                raise ValueError(f'{key} no puede estar vacío.')
        for key in encoders:
            if values[key] not in ('h264_nvenc', 'libx264'):
                raise ValueError(f'{key} debe ser h264_nvenc o libx264.')
        flags = values['worker_whisperx_flags']
        if any(f.split('=')[0] in ('--no_align', '--diarize', '--hf_token') for f in flags):
            raise ValueError('worker_whisperx_flags no admite flags que desactiven la alineación o usen un servicio externo.')
        gap = values['join_gap_seconds']
        if type(gap) not in (float, int) or not 0 <= gap <= 3:
            raise ValueError('join_gap_seconds debe estar entre 0 y 3 segundos.')
    except (OSError, ValueError, TypeError) as error:
        raise click.ClickException(str(error)) from None
    ctx.obj = {'config': values, 'json': json_output}


@cli.command()
@click.argument('trabajo')
@click.argument('archivo')
@click.option('--from-worker', '--from-dell', is_flag=True,
              help='Origen en el worker, sin prefijo. Ruta relativa a su carpeta personal. '
                   'No combines una barra invertida con comodines (*, ? o [).')
@click.pass_context
def ingest(ctx, trabajo, archivo, from_worker):
    """Guarda una copia verificada y de solo lectura de ARCHIVO."""
    execute(ctx, trabajo, 'ingest', source=archivo, from_worker=from_worker)


@cli.command()
@click.argument('trabajo')
@click.option('--language', type=click.Choice(['es', 'en']), default='es', show_default=True, help='Idioma de la grabación.')
@click.pass_context
def transcribe(ctx, trabajo, language):
    """Alinea palabras en el worker y devuelve JSON y SRT. Si está desconectado, vuelve a intentarlo cuando regrese."""
    execute(ctx, trabajo, 'transcribe', language=language)


@cli.command()
@click.argument('trabajo')
@click.option('--apply', is_flag=True, help='Valida el cuts.json editado y crea la siguiente versión.')
@click.option('--refresh', is_flag=True, help='Vuelve a detectar cortes y sustituye el borrador editable; conserva las revisiones anteriores.')
@click.pass_context
def propose(ctx, trabajo, apply, refresh):
    """Combina silencios del original con la transcripción y enumera cortes."""
    if apply and refresh:
        raise click.ClickException('Usa --apply o --refresh, no ambos.')
    execute(ctx, trabajo, 'proposal', apply=apply, refresh=refresh)


@cli.command()
@click.argument('trabajo')
@click.argument('revision')
@click.pass_context
def preview(ctx, trabajo, revision):
    """Crea una vista previa 720p con subtítulos para la REVISIÓN (por ejemplo v1)."""
    execute(ctx, trabajo, 'export', name=revision, preview=True)


@cli.command()
@click.argument('trabajo')
@click.argument('corte', type=click.IntRange(min=1))
@click.pass_context
def restore(ctx, trabajo, corte):
    """Recupera el metraje del CORTE en una nueva versión, sin aprobarla."""
    execute(ctx, trabajo, 'restore', number=corte)


@cli.command()
@click.argument('trabajo')
@click.argument('revision')
@click.pass_context
def approve(ctx, trabajo, revision):
    """Registra «Approve v1» tras la revisión; autoriza render, no publicación."""
    execute(ctx, trabajo, 'approve', name=revision)


@cli.command()
@click.argument('trabajo')
@click.argument('revision')
@click.pass_context
def render(ctx, trabajo, revision):
    """Exporta una revisión aprobada: MP4, SRT, rangos y línea de tiempo OTIO."""
    execute(ctx, trabajo, 'export', name=revision, preview=False)
