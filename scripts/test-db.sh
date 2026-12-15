#!/usr/bin/env bash
# Chỉ tạo cụm thử dùng socket trong thư mục tạm riêng của tiến trình.
set -euo pipefail
cd "$(dirname "$0")/.."
if command -v pg_config >/dev/null; then export PATH="$(pg_config --bindir):$PATH"; fi
unset DATABASE_URL PGHOSTADDR PGHOST PGSERVICE PGSERVICEFILE PGOPTIONS PGPORT PGUSER PGPASSWORD PGPASSFILE PGSSLMODE
export DOTENV_CONFIG_PATH=/dev/null CHECKPOINT_DISABLE=1
work=$(mktemp -d /tmp/toeic-db.XXXXXXXX)
cleanup_database() {
  if [[ -f "$work/data/postmaster.pid" ]]; then
    pg_ctl -D "$work/data" -m fast -w stop || return 1
  fi
  rm -rf -- "$work"
}
trap cleanup_database EXIT
initdb -D "$work/data" -U vocab --auth-local=trust --auth-host=reject -E UTF8 --locale=C >/dev/null
pg_ctl -D "$work/data" -o "-k $work -h '' -p 5432" -l "$work/log" -w start
export DATABASE_URL="postgresql://vocab@localhost:5432/postgres?host=$work"
[[ $(psql -XAt -v ON_ERROR_STOP=1 "$DATABASE_URL" -c 'SHOW unix_socket_directories') == "$work" ]]
[[ -z $(psql -XAt -v ON_ERROR_STOP=1 "$DATABASE_URL" -c 'SHOW listen_addresses') ]]
pnpm db:push
pnpm vocab:import
psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" <<'SQL'
INSERT INTO "CardRevision" ("entryId", revision, "sourceVersion", content)
SELECT id, 1, version, '{"test": true}' FROM "VocabularyEntry" WHERE id = 'tsl12-0019';
SQL
pnpm vocab:import
node --import tsx --input-type=commonjs <<'JS'
const assert = require('node:assert/strict')
const { Client } = require('pg')
const { readImport, writeImport } = require('./scripts/vocabulary.ts')
async function verify() {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    const batch = await readImport()
    await assert.rejects(writeImport(db, { ...batch, sha256: '0'.repeat(64) }), /phiên bản nguồn mới/)
    // Lỗi sau khi đã ghi nguồn và các từ phải hủy toàn bộ giao dịch.
    batch.metadata.version = 'rollback-test'
    batch.selection[0].entryId = 'missing'
    await assert.rejects(writeImport(db, batch), { code: '23503' })
  } finally {
    await db.end()
  }
}
verify().catch(() => { console.error('Sai kết quả kiểm tra phiên bản hoặc hoàn tác.'); process.exitCode = 1 })
JS
psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" <<'SQL'
DO $$
BEGIN
  IF (SELECT count(*) FROM "SourceSnapshot") <> 1 OR
     (SELECT count(*) FROM "VocabularyEntry") <> 1250 OR
     (SELECT count(*) FROM "PlannedCard") <> 100 OR
     (SELECT count(*) FROM "PlannedCard" WHERE focus) <> 50 OR
     (SELECT count(*) FROM "PlannedCard" p JOIN "VocabularyEntry" v
       ON v.version=p.version AND v.id=p."entryId" WHERE v.status='needs_review') <> 80 OR
     (SELECT count(*) FROM "CardRevision" WHERE content = '{"test": true}') <> 1 THEN
    RAISE EXCEPTION 'Sai dữ liệu sau lần nhập lại';
  END IF;
END $$;
SQL
printf '%s\n' 'Nhập lại đạt yêu cầu, bản sửa vẫn nguyên vẹn.'
