#!/usr/bin/env bash
set -euo pipefail
umask 077
compose=$(dirname "$0")/infra-compose.sh
base=${BACKUP_DIR:-/var/backups/toeic4self}
mkdir -p "$base"
work=$(mktemp -d "$base/.pending.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
"$compose" exec -T -u postgres db sh /opt/database/export.sh | tar -xf - -C "$work" counts data.dump
(cd "$work" && sha256sum counts data.dump > SHA256SUMS)
target="$base/$(date -u +%Y%m%dT%H%M%SZ)"
mv -T "$work" "$target"
printf '%s\n' "$target"
