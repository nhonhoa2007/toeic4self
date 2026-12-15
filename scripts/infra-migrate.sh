#!/usr/bin/env bash
set -euo pipefail
compose=$(dirname "$0")/infra-compose.sh
"$compose" run --rm --pull never --no-deps -T ops migrate
"$compose" exec -T -u postgres db psql -X -U operator -d participation -v ON_ERROR_STOP=1 -f /opt/database/access.sql
