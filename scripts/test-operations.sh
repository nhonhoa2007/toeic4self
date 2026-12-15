#!/usr/bin/env bash
# Cụm riêng, chỉ mở socket trong thư mục tạm 0700. Không dùng cấu hình PostgreSQL của dự án.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$(pg_config --bindir):$PATH"
work=$(mktemp -d /tmp/toeic-ops.XXXXXXXX)
cleanup_operations_database() {
  if [[ -f "$work/data/postmaster.pid" ]]; then
    pg_ctl -D "$work/data" -m fast -w stop || return 1
  fi
  rm -rf -- "$work"
}
trap cleanup_operations_database EXIT
unset DATABASE_URL PGHOSTADDR PGHOST PGSERVICE PGSERVICEFILE PGOPTIONS PGPORT PGUSER PGPASSWORD PGPASSFILE PGSSLMODE
unset CONTENT_RELEASE_PATH DISABLED_CARD_IDS
export DOTENV_CONFIG_PATH=/dev/null LOCAL_DRAFTS=1 ANALYTICS_ENABLED=1 COHORT=closed
initdb -D "$work/data" -U test_ops --auth-local=trust --auth-host=reject -E UTF8 --locale=C >/dev/null
pg_ctl -D "$work/data" -o "-k $work -h '' -p 5432" -l "$work/log" -w start
export DATABASE_URL="postgresql://test_ops@localhost:5432/postgres?host=$work"
export OPERATIONS_TEST_SOCKET="$work"
pnpm ops migrate
pnpm ops migrate
psql -Xq -v ON_ERROR_STOP=1 "$DATABASE_URL" -c 'CREATE ROLE learner_api LOGIN' -f deploy/database/access.sql
pnpm exec tsx tests/participation-db.ts
