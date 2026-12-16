#!/usr/bin/env bash
# Native Anki libraries only; never start the GUI or discover the user's profiles.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
python=${ANKI_PYTHON:-/usr/bin/python}
"$python" -c 'import anki.collection, anki.buildinfo'
work=$(mktemp -d /tmp/toeic-anki.XXXXXXXX)
cleanup_anki() {
  if [[ ${ANKI_TEST_KEEP:-0} == 1 ]]; then
    printf 'Private TEST artifacts retained: %s\n' "$work" >&2
  else
    rm -rf -- "$work"
  fi
}
trap cleanup_anki EXIT
export TOEIC_ANKI_TEST_ROOT="$work"
export XDG_CONFIG_HOME="$work/config" XDG_DATA_HOME="$work/data" XDG_CACHE_HOME="$work/cache"
export QT_QPA_PLATFORM=offscreen DOTENV_CONFIG_PATH=/dev/null ANKI_ENABLED=0
export PYTHONOPTIMIZE=0 PYTHONDONTWRITEBYTECODE=1
unset DISPLAY WAYLAND_DISPLAY DBUS_SESSION_BUS_ADDRESS CONTENT_RELEASE_PATH DISABLED_CARD_IDS
mkdir -m 700 "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_CACHE_HOME"
fixture=$(TMPDIR="$work" NODE_ENV=test pnpm exec tsx tests/release-fixture.ts)
[[ $fixture == "$work/part5-test-"*/test.json && -f $fixture ]]
pnpm content:release verify "$fixture"
pnpm content:release deck "$fixture" "$work/test.tsv"
"$python" tests/anki-runtime.py "$fixture" "$work/test.tsv"
