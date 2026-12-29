#!/usr/bin/env bash
set -eu
require_executable() {
  if [[ -z "$1" ]] || ! command -v -- "$1" >/dev/null || [[ -d "$1" ]]; then
    printf '%s\n' "$2" >&2
    exit 1
  fi
}
case "${1:-}" in
  narrate)
    shift
    require_executable "${TEHABLO_PYTHON:-}" 'No se encontró Python de TeHablo/Pocket TTS. Indicá TEHABLO_PYTHON.'
    set -- env PYTHONDONTWRITEBYTECODE=1 "$TEHABLO_PYTHON" narrate.py "$@"
    ;;
  transcribe)
    shift
    whisperx="${WHISPERX_BIN:-whisperx}"
    require_executable "$whisperx" 'No se encontró WhisperX. Indicá WHISPERX_BIN.'
    set -- env HF_HUB_OFFLINE=1 HF_HUB_DISABLE_TELEMETRY=1 PYTHONDONTWRITEBYTECODE=1 "$whisperx" "$@"
    ;;
  align)
    shift
    require_executable "${WHISPERX_PYTHON:-}" 'No se encontró Python de WhisperX. Indicá WHISPERX_PYTHON.'
    set -- env PYTHONDONTWRITEBYTECODE=1 "$WHISPERX_PYTHON" align.py "$@"
    ;;
esac
if [[ $# == 0 ]]; then
  printf 'Uso: bash heavy.sh COMANDO [ARGUMENTOS]\n' >&2
  exit 2
fi
exec flock "${CREATIVE_STACK_HEAVY_LOCK:-/var/tmp/recursos-x-heavy.lock}" bash -ec '
  memory=$(free -m)
  printf "%s\n" "$memory"
  awk '\''/^Mem:/ {ok=($NF >= 2500)} END {exit !ok}'\'' <<< "$memory" || {
    printf "Se necesitan 2500 MiB de memoria disponible.\n" >&2
    exit 1
  }
  TMPDIR=$(mktemp -d -p /var/tmp)
  export TMPDIR
  trap '\''rmdir -- "$TMPDIR" 2>/dev/null || printf "Scratch pendiente: %s\n" "$TMPDIR" >&2'\'' EXIT
  if [[ $1 == npm ]]; then
    env -i PATH="$PATH" HOME="$TMPDIR" TMPDIR="$TMPDIR" \
      npm_config_cache="${npm_config_cache:-$TMPDIR/npm}" npm_config_userconfig="$TMPDIR/user.npmrc" \
      npm_config_globalconfig="$TMPDIR/global.npmrc" npm_config_update_notifier=false "$@"
  else
    "$@"
  fi
' bash "$@"
