import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import opentimelineio as otio
import pytest


TOOL = Path(__file__).resolve().parents[1] / 'video-cut'
SCRATCH = os.environ.get('TMPDIR', '/var/tmp')


@pytest.fixture(scope='module')
def clip():
    with TemporaryDirectory(prefix='video-cut-tests-', dir=SCRATCH) as tmp:
        source = Path(tmp) / "toma de Ana's.mp4"
        subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-n', '-f', 'lavfi', '-i',
                        'testsrc2=size=320x180:rate=30:duration=6', '-f', 'lavfi', '-i',
                        "aevalsrc='0.25*sin(2*PI*440*t)*(between(t,0,0.8)+between(t,1.6,2.2)+"
                        "between(t,2.3,2.5)+between(t,2.7,3.3)+between(t,4.4,5.9))':s=48000", '-t', '6', '-c:v', 'libx264',
                        '-threads', '2', '-c:a', 'aac', str(source)], check=True)
        yield source


@pytest.fixture
def lab(clip):
    with TemporaryDirectory(prefix='video-cut-case-', dir=SCRATCH) as tmp:
        home = Path(tmp)
        ssh, rsync, whisper = (home / name for name in ('ssh.py', 'rsync', 'whisper.py'))
        ssh.write_text('''import os, shlex, subprocess, sys
from pathlib import Path
if os.environ.get('WORKER_DOWN'): sys.exit(255)
assert sys.argv[1:3] == ['--option', 'one "quoted" value']
args = sys.argv[3:]
user = args.pop(1) if args[:1] == ['-l'] else None
if user: args.pop(0)
host, command, *remaining = args
with Path(__file__).with_name('ssh-hosts').open('a') as log:
    print(f'{user}@{host}' if user else host, file=log)
if command == 'hostname': print(os.environ.get('SSH_HOSTNAME', 'fixture-worker'))
elif command == 'rsync': os.execvp(command, [command, *remaining])
else:
    os.environ['PATH'] = str(Path(__file__).parent) + os.pathsep + os.environ['PATH']
    sys.exit(subprocess.run(shlex.split(command)).returncode)
''')
        hostname = home / 'hostname'
        hostname.write_text('#!/bin/sh\nprintf "%s\\n" "${REMOTE_HOSTNAME:-fixture-worker}"\n')
        hostname.chmod(0o700)
        # Match a launcher that doesn't preserve the worker's working directory.
        launch = home / 'flatpak-like'
        launch.write_text('#!/bin/sh\ncd /\nexec "$@"\n')
        launch.chmod(0o700)
        rsync.write_text(f'#!{sys.executable} -B\n' + '''from pathlib import Path
import shutil, sys
assert '--delete' not in sys.argv
assert '--protect-args' in sys.argv
with Path(__file__).with_name('transfers').open('a') as log: print('rsync', file=log)
src, dest = (Path(x.split(':', 1)[-1]) for x in sys.argv[-2:])
shutil.copyfile(src, dest)
''')
        rsync.chmod(0o700)
        whisper.write_text('''import json, os, sys
from pathlib import Path
assert os.environ['HF_HUB_OFFLINE'] == '1'
assert '--no_align' not in sys.argv
assert sys.argv[sys.argv.index('--language') + 1] == 'es'
a = Path(sys.argv[1]); assert a.is_absolute() and a.is_file()
d = Path(sys.argv[sys.argv.index('--output_dir') + 1])
segments = [{'start': s, 'end': e, 'text': t, 'words':
             [{'start': s + i*(e-s)/len(t.split()), 'end': s + (i+1)*(e-s)/len(t.split()), 'word': w}
              for i,w in enumerate(t.split())]}
            for s,e,t in [(0.0, 0.8, 'Inicio aquí'), (1.6, 2.2, 'Frase otra vez'),
                          (2.3, 2.5, 'eh'), (2.7, 3.3, 'Frase otra vez'), (4.4, 5.9, 'Sigue aquí')]]
if os.environ.get('TRANSCRIPT_JSON'):
    segments = json.loads(os.environ['TRANSCRIPT_JSON'])
(d / (a.stem + '.json')).write_text(json.dumps({'segments': segments}))
(d / (a.stem + '.srt')).write_text('1\\n00:00:00,000 --> 00:00:00,800\\nInicio aquí\\n', encoding='utf-8')
''')
        config = home / 'config.json'
        vm = home / 'vm'
        worker = home / "worker's jobs"
        local_media = home / 'local-media'
        local_media.write_text('#!/bin/sh\nprintf "%s\\n" "$1" >> "$(dirname "$0")/local-media.log"\nexec "$@"\n')
        local_media.chmod(0o700)
        cfg = {'job_root': str(vm), 'worker_job_root': str(worker), 'worker_hostname': 'fixture-worker',
               'worker_ssh': [sys.executable, '-B', str(ssh), '--option', 'one "quoted" value'],
               'worker_ssh_host': 'fake', 'worker_ffmpeg': [str(launch), 'ffmpeg'],
               'worker_ffprobe': [str(launch), 'ffprobe'],
               'vm_ffmpeg': [str(local_media), 'ffmpeg'], 'vm_ffprobe': [str(local_media), 'ffprobe'],
               'worker_encoder': 'libx264', 'vm_encoder': 'libx264',
               'worker_whisperx': [sys.executable, str(whisper)]}
        config.write_text(json.dumps(cfg), encoding='utf-8')

        def run(*args, env=None, real_rsync=False):
            path = os.environ['PATH']
            if not real_rsync:
                path = str(home) + os.pathsep + path
            return subprocess.run([sys.executable, '-B', str(TOOL), '--config', str(config), '--json', *map(str, args)],
                                  env={**os.environ, 'PATH': path, **(env or {})}, text=True, capture_output=True, timeout=60)

        yield run, vm / 'demo', clip


def success(result):
    assert (result.returncode, result.stderr) == (0, '')
    return json.loads(result.stdout)


def failure(result, text):
    assert (result.returncode, result.stdout, result.stderr) == (1, '', f'Error: {text}\n')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def put(path, value):
    path.write_text(json.dumps(value), encoding='utf-8')


def source_to_proposal(run, source):
    success(run('ingest', 'demo', source))
    transcription = success(run('transcribe', 'demo'))
    assert Path(transcription['srt']).is_file()
    assert json.loads(Path(transcription['transcript']).read_text())['segments'][0]['words'][0]['start'] == 0
    result = success(run('propose', 'demo'))
    assert result['revision'] == 'v1'
    return Path(result['cuts']), result


def test_original_copy_unchanged(lab):
    run, _, source = lab
    original_mode = source.stat().st_mode
    before = digest(source)
    result = success(run('ingest', 'demo', source))
    original = Path(result['original'])
    assert original.parent.name == 'originals'
    assert (result['sha256'], digest(original), digest(source)) == (before,) * 3
    assert original.stat().st_mode & 0o222 == 0
    assert source.stat().st_mode == original_mode
    failure(run('ingest', 'demo', source), 'El trabajo ya tiene un original.')
    assert digest(original) == before


def test_worker_source_copy_unchanged(lab):
    run, _, source = lab
    before = digest(source)
    failure(run('ingest', 'demo', f'dell:{source}'), 'Para un archivo del worker, usa ingest TRABAJO RUTA --from-worker (sin prefijo).')
    result = success(run('ingest', 'demo', source, '--from-dell'))  # Retain the original spelling as an alias.
    assert digest(Path(result['original'])) == digest(source) == before


@pytest.mark.parametrize(('key', 'value', 'message'), [
    ('worker_hostname', None, 'Falta configurar worker_hostname.'),
    ('worker_hostname', 'two hosts', 'worker_hostname debe ser un hostname sin espacios.'),
    ('vm_ffmpeg', [], 'vm_ffmpeg no puede estar vacío.'),
    ('worker_ssh', 'ssh worker', 'worker_ssh debe ser una lista de argumentos de texto.'),
    ('job_root', '', 'job_root debe ser una ruta no vacía.'),
    ('worker_ssh_host', '-bad', 'worker_ssh_host debe ser un destino SSH sin ruta ni puerto.'),
    ('worker_encoder', 'unknown', 'worker_encoder debe ser h264_nvenc o libx264.'),
    ('worker_whisperx_flags', ['--no_align'],
     'worker_whisperx_flags no admite flags que desactiven la alineación o usen un servicio externo.'),
    ('worker_rsync_host', 'another-alias', 'Clave de configuración desconocida: worker_rsync_host.'),
])
def test_config_invalid_values_do_not_create_a_job(lab, key, value, message):
    run, job, source = lab
    root = job.parents[1]
    path = root / 'config.json'
    values = json.loads(path.read_text())
    if value is None:
        del values[key]
    else:
        values[key] = value
    put(path, values)
    before = set(root.iterdir())
    failure(run('ingest', 'demo', source), message)
    assert set(root.iterdir()) == before
    assert not job.parent.exists()


def test_config_rejects_example_remote_placeholders(lab):
    run, job, source = lab
    root = job.parents[1]
    example = json.loads((TOOL.parent / 'config.example.json').read_text())
    put(root / 'config.json', {**example, 'job_root': str(job.parent)})
    failure(run('ingest', 'demo', source), 'Falta configurar worker_hostname.')
    assert not job.parent.exists()
    assert not (root / 'transfers').exists()
    assert not (root / 'ssh-hosts').exists()


@pytest.mark.parametrize('gap', [4, -0.1, True, '0.4', float('nan')])
def test_config_bad_join_gap_is_rejected_before_transfer(lab, gap):
    run, job, source = lab
    root = job.parents[1]
    path = root / 'config.json'
    put(path, {**json.loads(path.read_text()), 'join_gap_seconds': gap})
    failure(run('ingest', 'demo', source, '--from-worker'), 'join_gap_seconds debe estar entre 0 y 3 segundos.')
    assert not job.parent.exists()
    assert not (root / 'transfers').exists()
    assert not (root / 'ssh-hosts').exists()


def test_transfer_destination_is_the_verified_host(lab):
    run, job, source = lab
    root = job.parents[1]
    path = root / 'config.json'
    put(path, {**json.loads(path.read_text()), 'worker_ssh_host': 'editor@verified-alias'})
    result = success(run('ingest', 'demo', source, '--from-worker', real_rsync=True))
    assert (root / 'ssh-hosts').read_text().splitlines() == ['editor@verified-alias'] * 4
    assert result['sha256'] == digest(source)
    transcript = success(run('transcribe', 'demo', real_rsync=True))
    assert Path(transcript['transcript']).is_file()
    assert digest(root / "worker's jobs/demo/inbox/source.mp4") == result['sha256']
    assert (root / 'ssh-hosts').read_text().splitlines() == ['editor@verified-alias'] * 13


def test_remote_source_rejects_backslash_with_wildcard_before_transfer(lab):
    run, job, clip = lab
    root = job.parents[1]
    source = root / r'scene\[1].mp4'
    source.write_bytes(clip.read_bytes())
    before = digest(source)
    failure(run('ingest', 'demo', source, '--from-worker'),
            'No se puede descargar una ruta con una barra invertida y un comodín (*, ? o [). '
            'Cambia el nombre del archivo o cópialo primero al equipo local.')
    assert not (root / 'transfers').exists()
    assert not (root / 'ssh-hosts').exists()
    assert not job.parent.exists()
    assert digest(source) == before


@pytest.mark.parametrize(('name', 'match'), [
    ('scene[12].mp4', 'scene1.mp4'),
    ('with*?.mp4', 'with12.mp4'),
    (r'with\slash.mp4', 'withslash.mp4'),
])
def test_remote_source_with_rsync_wildcards_is_literal(lab, name, match):
    run, job, clip = lab
    root = job.parents[1]
    source = root / name
    source.write_bytes(clip.read_bytes())
    decoy = root / match
    decoy.write_bytes(b'different file')
    before = digest(source)
    result = success(run('ingest', 'demo', source, '--from-worker', real_rsync=True))
    assert (result['sha256'], digest(Path(result['original'])), digest(source)) == (before,) * 3
    assert decoy.read_bytes() == b'different file'


def test_config_worker_hostname_is_checked_before_and_during_remote_command(lab):
    run, job, source = lab
    root = job.parents[1]
    path = root / 'config.json'
    put(path, {**json.loads(path.read_text()), 'worker_hostname': 'another-worker'})
    correct = {'SSH_HOSTNAME': 'another-worker', 'REMOTE_HOSTNAME': 'another-worker'}
    wrong = 'SSH no identificó al worker con el hostname configurado.'
    for env in ({**correct, 'SSH_HOSTNAME': 'other'}, {**correct, 'REMOTE_HOSTNAME': 'other'}):
        failure(run('ingest', 'demo', source, '--from-worker', env=env), wrong)
        assert not (root / 'transfers').exists()
        assert not (job / 'originals').exists()
    result = success(run('ingest', 'demo', source, '--from-worker', env=correct))
    assert (root / 'transfers').read_text() == 'rsync\n'
    assert Path(result['original']).parents[1] == job
    assert result['sha256'] == digest(source)


def test_config_uses_local_media_commands(lab):
    run, job, source = lab
    log = job.parents[1] / 'local-media.log'
    source_to_proposal(run, source)
    assert log.read_text().splitlines() == ['ffprobe', 'ffprobe', 'ffmpeg']
    offline = {'WORKER_DOWN': '1'}
    assert success(run('preview', 'demo', 'v1', env=offline))['host'] == 'VM'
    success(run('approve', 'demo', 'v1'))
    assert success(run('render', 'demo', 'v1', env=offline))['host'] == 'VM'
    assert log.read_text().splitlines() == ['ffprobe', 'ffprobe', 'ffmpeg', 'ffmpeg', 'ffprobe', 'ffmpeg', 'ffprobe']


@pytest.mark.parametrize(('pairs', 'error'), [
    ([(2, 3), (1, 2)], 'Los cortes deben estar ordenados.'),
    ([(1, 3), (2, 4)], 'Los cortes no pueden solaparse.'),
    ([(-1, 1)], 'Corte 1 fuera del vídeo o vacío.'),
    ([(1, 1)], 'Corte 1 fuera del vídeo o vacío.'),
    ([(1, 7)], 'Corte 1 fuera del vídeo o vacío.'),
    ([(0, 3), (3, 6)], 'Los cortes no pueden eliminar todo el vídeo.'),
    ([(5.99, 6)], 'Corte 1 fuera del vídeo o vacío.'),
])
def test_invalid_cuts_do_not_consume_revision(lab, pairs, error):
    run, _, source = lab
    path, _ = source_to_proposal(run, source)
    draft = json.loads(path.read_text())
    old = draft['cuts']
    draft['cuts'] = [dict(id=i, start=a, end=b, kind='pausa') for i, (a, b) in enumerate(pairs, 1)]
    put(path, draft)
    before = path.read_bytes()
    failure(run('propose', 'demo', '--apply'), error)
    assert path.read_bytes() == before
    draft['cuts'] = old
    put(path, draft)
    assert success(run('propose', 'demo', '--apply'))['revision'] == 'v2'


def test_review_restore_approve_and_exports(lab):
    run, _, source = lab
    path, initial = source_to_proposal(run, source)
    draft = json.loads(path.read_text())
    assert {c['kind'] for c in draft['cuts']} == {'pausa', 'muletilla', 'retoma'}
    assert 'Corte 1' in Path(initial['list']).read_text()
    draft['cuts'] = [dict(id=3, start=1, end=2, kind='pausa'), dict(id=5, start=3, end=4, kind='pausa')]
    put(path, draft)
    revision = success(run('propose', 'demo', '--apply'))
    keep = json.loads(Path(revision['keep']).read_text())
    assert keep['keep_frames'] == [[0, 30], [60, 90], [120, 180]]
    failure(run('render', 'demo', 'v2'), 'v2 no tiene una aprobación válida.')
    failure(run('approve', 'demo', 'v2'), 'Primero genera la vista previa de v2.')
    preview = success(run('preview', 'demo', 'v2'))
    assert preview['host'] == 'worker'
    assert media(Path(preview['video']))['video']['height'] == 720
    approved = success(run('approve', 'demo', 'v2'))
    assert (approved['revision'], approved['source_sha256']) == ('v2', digest(source))
    failure(run('restore', 'demo', '999'), 'No existe el corte 999 en v2.')
    restored = success(run('restore', 'demo', '3'))
    assert restored['revision'] == 'v3'
    assert json.loads(Path(restored['keep']).read_text())['keep_frames'] == [[0, 90], [120, 180]]
    failure(run('render', 'demo', 'v3'), 'v3 no tiene una aprobación válida.')
    final = success(run('render', 'demo', 'v2'))
    assert final['host'] == 'worker'
    check_export(final, 4, [0, 60, 120], source)
    assert '00:00:02,400 --> 00:00:03,900' in Path(final['captions']).read_text()
    assert digest(source) == approved['source_sha256']
    p = subprocess.run([sys.executable, '-B', str(Path(__file__).with_name('check_live.py')),
                        str(Path(final['video']).parents[2]), 'v2'], capture_output=True, text=True)
    metrics = success(p)
    assert (metrics['duration_s'], metrics['joins_s']) == (4.0, [1.0, 2.0])


@pytest.mark.parametrize('target', ['source', 'revision'])
def test_reject_changed_binding(lab, target):
    run, _, source = lab
    ingested = success(run('ingest', 'demo', source))
    success(run('transcribe', 'demo'))
    success(run('propose', 'demo'))
    success(run('preview', 'demo', 'v1'))
    success(run('approve', 'demo', 'v1'))
    if target == 'source':
        original = Path(ingested['original'])
        original.chmod(0o600)
        with original.open('ab') as f:
            f.write(b'changed')
        failure(run('render', 'demo', 'v1'), 'El original no coincide con su SHA-256.')
    else:
        # v1 remains the publicly named snapshot, not the mutable proposal.
        snapshot = Path(ingested['original']).parents[1] / 'review' / 'v1' / 'revision.json'
        doc = json.loads(snapshot.read_text())
        doc['cuts'] = []
        snapshot.chmod(0o600)  # Simulate an out-of-band change by the file owner.
        put(snapshot, doc)
        failure(run('render', 'demo', 'v1'), 'v1 no tiene una aprobación válida.')


def test_worker_offline_exits_or_renders_locally(lab):
    run, _, source = lab
    success(run('ingest', 'demo', source))
    offline = {'WORKER_DOWN': '1'}
    failure(run('transcribe', 'demo', env=offline), 'El worker no está disponible. Vuelve a ejecutar transcribe cuando esté disponible.')
    failure(run('propose', 'demo'), 'Falta la transcripción. Ejecuta transcribe primero.')
    success(run('transcribe', 'demo'))
    revision = success(run('propose', 'demo'))
    preview = success(run('preview', 'demo', revision['revision'], env=offline))
    assert preview['host'] == 'VM'
    success(run('approve', 'demo', revision['revision']))
    failure(run('render', 'demo', revision['revision'], env={'SSH_HOSTNAME': 'other'}),
            'SSH no identificó al worker con el hostname configurado.')
    final = success(run('render', 'demo', revision['revision'], env=offline))
    assert final['host'] == 'VM'
    kept = json.loads(Path(revision['keep']).read_text())['keep_frames']
    check_export(final, sum(b-a for a, b in kept)/30, [a for a, _ in kept], source)


def timed_segment(start, end, text):
    tokens = text.split()
    duration = (end-start)/len(tokens)
    return {'start': start, 'end': end, 'text': text, 'words': [
        {'start': start+i*duration, 'end': start+(i+1)*duration, 'word': w} for i, w in enumerate(tokens)]}


def proposed_with_audio(lab, duration, audio_end, voiced, segments, config=None):
    run, job, _ = lab
    if config:
        path = job.parents[1] / 'config.json'
        put(path, {**json.loads(path.read_text()), **config})
    source = job.parents[1] / 'audio-pilot.mp4'
    gates = '+'.join(f'between(t,{start},{end})' for start, end in voiced)
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-n', '-f', 'lavfi', '-i',
                    f'color=s=160x90:r=30:d={duration}', '-f', 'lavfi', '-i',
                    f"aevalsrc='0.25*sin(2*PI*440*t)*({gates})':s=48000:d={audio_end}",
                    '-c:v', 'libx264', '-threads', '2', '-c:a', 'aac', str(source)], check=True)
    success(run('ingest', 'demo', source))
    success(run('transcribe', 'demo', env={'TRANSCRIPT_JSON': json.dumps(segments)}))
    result = success(run('propose', 'demo'))
    return json.loads(Path(result['cuts']).read_text())['cuts'], Path(result['list']).read_text()


def test_live_proposal_shape(lab):
    segments = [timed_segment(0, 4.64, 'Hoy quiero mostrar cómo preparo todo antes de trabajar.'),
                timed_segment(7.14, 10.34, 'Lo primero que hago es revisar la memoria disponible'),
                timed_segment(10.74, 14.74, 'Lo primero que hago es revisar la memoria disponible antes de empezar.'),
                timed_segment(17.74, 23.18, 'Eh, bueno, este, después abro el proyecto y leo las tareas pendientes.'),
                timed_segment(23.68, 27.60, 'Con eso ya puedo trabajar tranquilo. Gracias por mirar.')]
    filler = segments[3]['words']
    filler[0].update(start=14.516, end=18.279)
    filler[1].update(start=18.30, end=18.59)
    filler[2].update(start=18.61, end=19.08)
    # Give the retained words a calibrated interval after the fillers.
    segments[3]['words'][3:] = timed_segment(19.20, 23.18, 'después abro el proyecto y leo las tareas pendientes.')['words']
    retained = segments[0]['words'] + segments[2]['words'] + segments[3]['words'][3:] + segments[4]['words']
    # WhisperX may put the two takes into one segment with no terminal punctuation between them.
    segments[1]['words'].extend(segments.pop(2)['words'])
    cuts, summary = proposed_with_audio(lab, 30.67, 29.40,
        [(0, 4.64), (7.14, 10.34), (10.74, 14.74), (17.74, 23.18), (23.68, 27.60)], segments)
    assert [(c['start'], c['end']) for c in cuts] == [
        pytest.approx((4.84, 6.94), abs=0.25), pytest.approx((7.14, 10.34), abs=0.25),
        pytest.approx((15.14, 19.10), abs=0.25), pytest.approx((28.0, 30.67), abs=0.25)]
    assert all(c['end'] <= w['start'] + 1e-8 or c['start'] >= w['end'] - 1e-8 for c in cuts for w in retained)
    assert [c['id'] for c in cuts] == [1, 2, 3, 4]
    assert 'pausa larga' in summary and 'frase repetida' in summary and 'muletilla' in summary
    assert 'Eh, bueno, este,' in summary and 'Lo primero que hago es revisar la memoria disponible' in summary
    assert all(c['reason'] and isinstance(c['words'], str) for c in cuts)
    print(summary)
    # Regeneration is allowed for a job already reviewed; its old snapshot stays addressable.
    run, job, _ = lab
    old = job / 'review/v1/cortes.txt'
    original = old.read_bytes()
    failure(run('propose', 'demo', '--apply', '--refresh'), 'Usa --apply o --refresh, no ambos.')
    renewed = success(run('propose', 'demo', '--refresh'))
    assert renewed['revision'] == 'v2' and old.read_bytes() == original
    assert json.loads(Path(renewed['cuts']).read_text())['cuts'] == cuts


def test_conversational_words_and_short_pauses_are_kept(lab):
    segments = [timed_segment(0, 2.2, 'Este servidor tiene un disco bueno de repuesto.'),
                timed_segment(2.67, 3.1, 'Sí.'), timed_segment(3.54, 3.98, 'Sí.')]
    cuts, summary = proposed_with_audio(lab, 4.0, 4.0, [(0, 2.2), (2.67, 3.1), (3.54, 3.98)], segments)
    assert cuts == [] and 'Sin cortes.' in summary


def test_clean_clip_yields_no_cuts(lab):
    cuts, summary = proposed_with_audio(lab, 3, 3, [(0, 3)],
                                      [timed_segment(0, 3, 'Profundamente tranquila, reviso el proyecto con calma.')])
    assert cuts == [] and 'Sin cortes.' in summary


def test_configurable_join_gap(lab):
    segments = [timed_segment(0, 1, 'Una frase.'), timed_segment(3, 4, 'Otra frase.')]
    cuts, _ = proposed_with_audio(lab, 4, 4, [(0, 1), (3, 4)], segments, {'join_gap_seconds': 1.0})
    assert [(c['start'], c['end']) for c in cuts] == [pytest.approx((1.5, 2.5), abs=0.05)]


def test_launcher_uses_its_venv_through_symlink(lab):
    _, job, _ = lab
    symlink = job.parents[1] / 'video-cut'
    symlink.symlink_to(TOOL)
    env = {'PATH': f'{Path(sys.executable).parent}:/usr/bin:/bin', 'LANG': 'C.UTF-8', 'TMPDIR': SCRATCH}
    p = subprocess.run([str(symlink), '--help'], env=env, text=True, capture_output=True)
    assert (p.returncode, p.stderr) == (0, '')
    assert 'ingest' in p.stdout
    missing = subprocess.run([str(symlink), '--json', 'clip', 'demo', '0', '1'], env=env, text=True,
                             capture_output=True, timeout=60)
    failure(missing, 'Indica --config ARCHIVO; usa config.example.json como plantilla.')
    assert not job.exists()


def media(path):
    p = subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', str(path)],
                       check=True, text=True, capture_output=True)
    return {x['codec_type']: x for x in json.loads(p.stdout)['streams']}


@pytest.mark.parametrize(('framing', 'options'), [('crop', ['--position', '100']), ('fit', [])])
def test_vertical_clip(lab, framing, options):
    run, job, source = lab
    root = job.parents[1]
    literal = root / "toma: [1], ñ's; \\demo.mp4"
    literal.write_bytes(source.read_bytes())
    scratch = root / "temporal: [1], ñ's; \\demo"
    scratch.mkdir()
    env = {'TMPDIR': str(scratch), 'SSH_HOSTNAME': 'wrong'}  # Vertical work is local even if SSH would fail.
    segment = timed_segment(0.9, 2.7,
                            '¿Aquí está el código? Sí: «España»; [línea], {llave} y <tag> \\ ruta.')
    before = digest(literal)
    ingested = success(run('ingest', 'demo', literal))
    success(run('transcribe', 'demo', env={'TRANSCRIPT_JSON': json.dumps([segment])}))
    ssh_log = root / 'ssh-hosts'
    ssh_before = ssh_log.read_bytes()

    clip = success(run('clip', 'demo', 1, 2.7, '--framing', framing, *options, env=env))
    assert (clip['revision'], clip['duration_s']) == ('v1', 1.7)
    assert json.loads(Path(clip['keep']).read_text())['keep_frames'] == [[30, 81]]
    assert not (job / 'work/cuts.json').exists()
    failure(run('approve', 'demo', 'v1', env=env), 'Primero genera la vista previa de v1.')
    failure(run('render', 'demo', 'v1', env=env), 'v1 no tiene una aprobación válida.')
    assert not (job / 'deliverables').exists()

    preview = success(run('preview', 'demo', 'v1', env=env))
    approval = success(run('approve', 'demo', 'v1', env=env))
    final = success(run('render', 'demo', 'v1', env=env))
    assert preview['host'] == final['host'] == 'VM'
    assert preview['duration_s'] == final['duration_s'] == 1.7
    assert approval['revision'] == 'v1'
    check_export(final, 1.7, [30], literal)
    streams = media(final['video'])
    video, audio = streams['video'], streams['audio']
    assert (video['width'], video['height'], video['pix_fmt'], video['nb_frames']) == (1080, 1920, 'yuv420p', '51')
    assert video['start_time'] == audio['start_time'] == '0.000000'
    assert digest(Path(preview['video'])) == digest(Path(final['video']))
    srt = Path(final['captions']).read_text(encoding='utf-8')
    assert srt == Path(preview['captions']).read_text(encoding='utf-8')
    cues = srt.strip().split('\n\n')
    assert len(cues) >= 2 and any(len(cue.splitlines()[2:]) == 2 for cue in cues)
    assert all(1 <= len(cue.splitlines()[2:]) <= 2 for cue in cues)
    assert cues[0].splitlines()[1].startswith('00:00:00,000 --> ')
    assert cues[-1].splitlines()[1].endswith('00:00:01,700')
    text = ' '.join(line for cue in cues for line in cue.splitlines()[2:])
    assert text == '¿Aquí está el código? Sí: «España»; [línea], ｛llave｝ y ‹tag› ＼ ruta.'
    target = Path(final['video']).parent
    output_before = {p.name: digest(p) for p in target.iterdir()}
    failure(run('render', 'demo', 'v1', env=env), f'Ya existe una salida para v1: {target}')
    assert {p.name: digest(p) for p in target.iterdir()} == output_before
    assert digest(Path(ingested['original'])) == digest(literal) == before
    assert ssh_log.read_bytes() == ssh_before


def test_invalid_clip_does_not_consume_revision(lab):
    run, job, source = lab
    success(run('ingest', 'demo', source))
    for a, b in [(-1, 1), (2, 1), (1, 1), (1, 6.1), (5.99, 6), ('nan', 1)]:
        failure(run('clip', '--', 'demo', a, b), 'Intervalo fuera del vídeo o vacío.' if a != 'nan'
                else 'Se requieren tiempos numéricos finitos.')
    failure(run('clip', 'demo', 0, 1, '--position', 100), 'Usa --position solo con --framing crop.')
    assert not (job / 'review').exists() and not (job / 'work').exists()
    success(run('transcribe', 'demo'))
    clip = success(run('clip', 'demo', 0, 6))
    assert (clip['revision'], clip['duration_s']) == ('v1', 6.0)


@pytest.mark.parametrize('changed', ['interval', 'framing', 'transcript', 'srt', 'video'])
def test_vertical_approval_rejects_changes(lab, changed):
    run, job, source = lab
    success(run('ingest', 'demo', source))
    success(run('transcribe', 'demo'))
    success(run('clip', 'demo', 0, 0.4, '--framing', 'crop', '--position', 0))
    preview = success(run('preview', 'demo', 'v1'))
    success(run('approve', 'demo', 'v1'))
    revision = job / 'review/v1/revision.json'
    approval = job / 'review/v1/approval.json'
    approved = approval.read_bytes()
    error = 'v1 no tiene una aprobación válida.'
    if changed in ('interval', 'framing'):
        doc = json.loads(revision.read_text())
        doc['clip']['end' if changed == 'interval' else 'position'] = 0.7 if changed == 'interval' else 50
        revision.chmod(0o600)
        put(revision, doc)
    elif changed == 'transcript':
        path = job / 'work/transcript/transcript.json'
        path.chmod(0o600)
        text = path.read_text()
        path.write_text(text.replace('Inicio', 'Cambio'))
        error = 'La transcripción no coincide con la revisión.'
    else:
        path = Path(preview['captions' if changed == 'srt' else 'video'])
        with path.open('ab') as f:
            f.write(b'changed')
    failure(run('render', 'demo', 'v1'), error)
    assert approval.read_bytes() == approved
    assert not (job / 'deliverables').exists()


@pytest.mark.parametrize(('size', 'framing'), [('321x181', 'fit'), ('180x320', 'crop')])
def test_vertical_without_audio(lab, size, framing):
    run, job, _ = lab
    source = job.parents[1] / 'sin audio.mkv'
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-n', '-f', 'lavfi', '-i',
                    f'testsrc=size={size}:rate=25:duration=0.4', '-c:v', 'ffv1', '-threads', '2',
                    '-pix_fmt', 'yuv444p', str(source)], check=True)
    success(run('ingest', 'demo', source))
    success(run('clip', 'demo', 0, 0.4, '--framing', framing))
    success(run('preview', 'demo', 'v1'))
    success(run('approve', 'demo', 'v1'))
    final = success(run('render', 'demo', 'v1'))
    streams = media(final['video'])
    assert set(streams) == {'video'}
    video = streams['video']
    assert (video['width'], video['height'], video['pix_fmt'], video['nb_frames']) == (1080, 1920, 'yuv420p', '10')
    assert Path(final['captions']).read_bytes() == b''
    assert not (job.parents[1] / 'ssh-hosts').exists()


def test_vertical_without_speech_preserves_horizontal_revision(lab):
    run, job, source = lab
    draft, _ = source_to_proposal(run, source)
    unchanged = draft.read_bytes()
    success(run('clip', 'demo', 3.4, 4.2))  # Inside the existing quiet gap.
    assert draft.read_bytes() == unchanged
    success(run('preview', 'demo', 'v2'))
    success(run('approve', 'demo', 'v2'))
    final = success(run('render', 'demo', 'v2'))
    assert Path(final['captions']).read_bytes() == b''
    check_export(final, 0.8, [102], source)
    restored = success(run('restore', 'demo', 1))
    assert restored['revision'] == 'v3'
    assert 'Corte 1:' not in Path(restored['list']).read_text()
    preview = success(run('preview', 'demo', 'v3'))
    streams = media(preview['video'])
    assert (streams['video']['width'], streams['video']['height']) == (1280, 720)
    assert (job / 'review/v1/revision.json').is_file()


def test_rotation_is_rejected_before_creating_original(lab):
    run, job, source = lab
    rotated = job.parents[1] / 'rotación.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-n', '-display_rotation', '90', '-i', str(source), '-c', 'copy',
                    str(rotated)], check=True)
    assert any(s.get('rotation') == 90 for s in media(rotated)['video']['side_data_list'])
    before = digest(rotated)
    failure(run('ingest', 'demo', rotated), 'El piloto requiere vídeo SDR de 8 bits sin metadatos de rotación.')
    assert not (job / 'originals').exists() and not (job / 'review').exists()
    assert digest(rotated) == before


def check_export(result, duration, starts, source):
    streams = media(result['video'])
    assert streams['video']['codec_name'] == 'h264'
    assert streams['audio']['codec_name'] == 'aac'
    assert abs(float(streams['video']['duration']) - duration) < 0.034
    assert abs(float(streams['video']['duration']) - float(streams['audio']['duration'])) < 0.034
    assert Path(result['captions']).is_file()
    timeline = otio.adapters.read_from_file(result['timeline'])
    assert [track.kind for track in timeline.tracks] == ['Video', 'Audio']
    for track in timeline.tracks:
        assert [c.source_range.start_time.value for c in track] == starts
        assert abs(track.duration().to_seconds() - duration) < 1e-8
        assert all(c.media_reference.target_url.endswith('/originals/source.mp4') for c in track)
        assert source.is_file()
