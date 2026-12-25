"""Fixed operations sent to the worker over the verified SSH transport."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shlex
import subprocess
import sys
from tempfile import mkdtemp


WORKER_IDENTITY_ERROR = 'SSH no identificó al worker con el hostname configurado.'


def checked_path(value, base):
    path = Path(value)
    path = path if path.is_absolute() else base / path
    if '..' in path.parts or path.resolve() != path:
        raise ValueError('Ruta con enlaces simbólicos o fuera de su directorio.')
    return path


def digest(path):
    with open(path, 'rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def main(action, data):
    if subprocess.check_output(['hostname'], text=True).strip() != data.get('hostname'):
        raise ValueError(WORKER_IDENTITY_ERROR)
    home = Path.home()
    if action == 'source':
        path = checked_path(data['path'], home)
        if not path.is_file():
            raise ValueError('El archivo de origen no existe en el worker.')
        return str(path), digest(path)

    root = checked_path(data['root'], home)
    job = checked_path(data['job'], root)
    if action == 'prepare':
        for name in ('inbox', 'work'):
            checked_path(name, job).mkdir(parents=True, exist_ok=True)
        return str(job), mkdtemp(prefix='run-', dir=job / 'work')

    inbox = checked_path('inbox', job)
    if action == 'cached':
        path = checked_path(data['file'], inbox)
        if not path.exists():
            return False
        if not path.is_file() or digest(path) != data['sha256']:
            raise ValueError('La copia del worker no coincide con su SHA-256.')
        return True
    work = checked_path(data['work'], job / 'work')
    if work.parent != job / 'work' or not work.name.startswith('run-'):
        raise ValueError('Directorio temporal inválido.')
    if action == 'stage':
        temp = checked_path('transfer', work)
        if digest(temp) != data['sha256']:
            raise ValueError('La transferencia al worker no coincide con su SHA-256.')
        temp.chmod(0o400)
        dest = checked_path(data['file'], inbox)
        try:
            os.link(temp, dest)
        except FileExistsError:
            if not dest.is_file() or digest(dest) != data['sha256']:
                raise ValueError('La copia del worker no coincide con su SHA-256.')
        temp.unlink()
        return str(dest)
    if action == 'clean':
        # Only disposable artifacts from this run. Never recurse into an inbox.
        import shutil
        shutil.rmtree(work)
        return None

    # Keep a kernel lock until the process exits, including after an SSH dropout.
    if action not in ('whisper', 'encode'):
        raise ValueError('Operación desconocida.')
    with checked_path('.heavy.lock', root).open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise ValueError('El worker ya está procesando otro vídeo.') from None
        with open('/proc/meminfo', encoding='ascii') as f:
            available = next(int(line.split()[1]) for line in f if line.startswith('MemAvailable:'))
        if available < 2500 * 1024:
            raise ValueError('El worker necesita 2500 MiB de memoria disponible.')
        src = checked_path(data['file'], inbox)
        if digest(src) != data['sha256']:
            raise ValueError('La copia del worker no coincide con su SHA-256.')
        env = {**os.environ, 'TMPDIR': '/var/tmp'}
        args = data['args']
        if action == 'whisper':
            args[0] = str(home / args[0]) if not Path(args[0]).is_absolute() else args[0]
            # WhisperX versions that invoke ffmpeg on PATH use the same local backend.
            shim = work / 'ffmpeg'
            shim.write_text('#!/bin/sh\nexec ' + shlex.join(data['ffmpeg']) + ' "$@"\n')
            shim.chmod(0o700)
            env.update(PATH=str(work) + os.pathsep + os.environ['PATH'], HF_HUB_OFFLINE='1',
                       TRANSFORMERS_OFFLINE='1', PYANNOTE_METRICS_ENABLED='0', HF_HUB_DISABLE_TELEMETRY='1',
                       HF_HUB_DISABLE_IMPLICIT_TOKEN='1', OMP_NUM_THREADS='2', MKL_NUM_THREADS='2',
                       OPENBLAS_NUM_THREADS='2', DO_NOT_TRACK='1')
        proc = subprocess.run(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT if action == 'whisper' else subprocess.PIPE,
                              cwd=work, env=env, text=True, timeout=data['remote_timeout'])
        if proc.returncode:
            detail = (proc.stderr or proc.stdout).strip().splitlines()[-6:]
            raise ValueError(f'{action} en el worker terminó con código {proc.returncode}: ' + ' / '.join(detail))
        if data.get('probe'):
            probe = subprocess.run(data['probe'], stdin=subprocess.DEVNULL, capture_output=True,
                                   cwd=work, env=env, text=True, timeout=60, check=True)
        if digest(src) != data['sha256']:
            raise ValueError('La copia del worker cambió durante el proceso.')
        return json.loads(probe.stdout) if data.get('probe') else None


if __name__ == '__main__':
    os.umask(0o077)
    try:
        print(json.dumps(main(sys.argv[1], json.loads(sys.argv[2]))))
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print(error, file=sys.stderr)
        sys.exit(1)
