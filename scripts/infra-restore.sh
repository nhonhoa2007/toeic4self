#!/usr/bin/env bash
# Luôn tạo project mới, không nhận URL hay tên đích từ bên ngoài.
set -euo pipefail
archive=${1:?Cần thư mục bản sao}
compose=$(dirname "$0")/infra-compose.sh
(cd "$archive" && sha256sum counts data.dump | cmp SHA256SUMS -)
INFRA_PROJECT=toeic-restore-$(openssl rand -hex 10)
export INFRA_PROJECT
printf 'INFRA_PROJECT=%s\n' "$INFRA_PROJECT" >&2
"$compose" up -d --wait --wait-timeout 120 db >&2
"$compose" exec -T -u postgres db pg_restore -U operator -d participation --single-transaction \
  --no-owner --no-privileges < "$archive/data.dump"
"$compose" exec -T -u postgres db psql -Xq -U operator -d participation -v ON_ERROR_STOP=1 -f /opt/database/access.sql
"$compose" exec -T -u postgres db psql -XqAt -U operator -d participation -v ON_ERROR_STOP=1 \
  -f /opt/database/counts.sql | diff -u "$archive/counts" -
cat "$archive/counts" >&2
printf '%s\n' "$INFRA_PROJECT"
