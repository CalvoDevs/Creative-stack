#!/usr/bin/env bash
set -euo pipefail
exec flock "${CREATIVE_STACK_HEAVY_LOCK:-/var/tmp/recursos-x-heavy.lock}" bash -c '
  set -euo pipefail
  memory=$(free -m)
  printf "%s\n" "$memory"
  available=$(awk "NR == 2 { print \$7 }" <<< "$memory")
  if [[ ! $available =~ ^[0-9]+$ ]] || (( available < 2500 )); then
    printf "Se requieren 2500 MB de memoria disponible.\n" >&2
    exit 75
  fi
  export TMPDIR=$(mktemp -d -p /var/tmp recursos-ui.XXXXXX)
  printf "Scratch: %s\n" "$TMPDIR"
  export npm_config_cache="${npm_config_cache:-$TMPDIR/npm}" npm_config_ignore_scripts=true
  exec "$@"
' bash "$@"
