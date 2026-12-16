#!/usr/bin/env bash
# Hai project ngẫu nhiên riêng, chỉ khởi chạy db, chỉ dọn đúng hai project thử.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
INFRA_PROJECT=toeic-drill-$(openssl rand -hex 10)
work=$(mktemp -d)
export INFRA_PROJECT INFRA_ENV_FILE="$work/test.env" BACKUP_DIR="$work/archives"
compose=scripts/infra-compose.sh
started=false
cleanup_drill() {
  local status=$?
  if [[ $started == true ]]; then
    "$compose" --profile ops down -v || status=1
    if [[ $images == --images ]]; then
      docker image rm "toeic4self-web:$INFRA_PROJECT" "toeic4self-ops:$INFRA_PROJECT" >/dev/null || status=1
    fi
  fi
  if [[ -f $work/restore.log ]]; then
    target=$(sed -n 's/^INFRA_PROJECT=//p' "$work/restore.log")
    if [[ $target =~ ^toeic-restore-[a-f0-9]{20}$ ]]; then
      INFRA_PROJECT="$target" "$compose" down -v || status=1
    fi
  fi
  rm -rf -- "$work"
  exit "$status"
}
images=${1:-}
trap cleanup_drill EXIT
for name in POSTGRES_PASSWORD APP_PASSWORD OPS_PASSWORD REVIEW_SECRET; do
  value=$(openssl rand -hex 32)
  printf '%s=%s\n' "$name" "$value"
done > "$INFRA_ENV_FILE"
printf '%s\n' SITE_URL=https://test.invalid CONTACT_EMAIL=test@test.invalid IMAGE_TAG="$INFRA_PROJECT" >> "$INFRA_ENV_FILE"
"$compose" --profile ops config --quiet
started=true
"$compose" up --wait --wait-timeout 90 -d db
if [[ $images == --images ]]; then
  "$compose" --profile ops build web ops
  scripts/infra-migrate.sh
  scripts/infra-maintenance.sh purge
  test -f "$BACKUP_DIR/.purged"
  # Không mount release, không xuất cổng hoặc nối mạng.
  docker run --rm -i --read-only --network none -e HOSTNAME=127.0.0.1 --entrypoint sh "toeic4self-web:$INFRA_PROJECT" -eu <<'SH'
test "$(id -u)" != 0
test -f server.js
test -d .next/static
for file in content releases backups .env* vocabulary-*.json toeic-starter.json scripts sql; do
  test ! -e "$file"
done
node server.js &
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { setTimeout } from 'node:timers/promises'
const probe = path => fetch('http://127.0.0.1:3000/api/' + path)
for (let i = 0; i < 40; i++) {
  if (await probe('health').catch(() => null)) break
  await setTimeout(250)
}
const health = await probe('health')
assert.equal(health.status, 200)
assert.equal(health.headers.get('x-content-type-options'), 'nosniff')
assert.equal((await probe('ready')).status, 503)
assert.ok(!(await probe('lessons')).ok)
JS
SH
else
  "$compose" exec -T -u postgres db psql -X -v ON_ERROR_STOP=1 -U operator -d participation < sql/participation.sql
  "$compose" exec -T -u postgres db psql -X -v ON_ERROR_STOP=1 -U operator -d participation -f /opt/database/access.sql
fi
"$compose" exec -T -u postgres db psql -X -v ON_ERROR_STOP=1 -U learner_api -d participation <<'SQL'
INSERT INTO participation.issues(request_id,cohort,lesson_id,version,kind)
SELECT gen_random_uuid(),'internal','01',1,'technical' FROM generate_series(1,3) ON CONFLICT (request_id) DO NOTHING;
SELECT e.first_start, i.state, l.total, d.expires_at
  FROM participation.events e, participation.issues i, participation.limits l, participation.erased d LIMIT 0;
DO $$ BEGIN
  IF has_table_privilege(current_user,'participation.issues','update') OR
     has_table_privilege(current_user,'participation.daily','select') THEN
    RAISE EXCEPTION 'Quyền web vượt phạm vi';
  END IF;
END $$;
SQL
# Không chỉ thử hộp lỗi: giữ cả sự kiện, dấu xóa, hạn mức và số gộp trong bản sao.
"$compose" exec -T -u postgres db psql -X -v ON_ERROR_STOP=1 -U operator -d participation <<'SQL'
INSERT INTO participation.events
  (browser_hash, session_id, cohort, source, kind, lesson_id, version, first_start, first_miss)
VALUES (decode(repeat('ab',32),'hex'), gen_random_uuid(), 'closed', 'origin', 'lesson_started', '01', 1, true, false);
INSERT INTO participation.erased (digest, expires_at)
VALUES (decode(repeat('cd',32),'hex'), now() + interval '10 minutes');
INSERT INTO participation.limits (action, minute, total)
VALUES ('event', date_trunc('minute',now()), 7);
INSERT INTO participation.archive SELECT * FROM participation.live_daily WHERE dimension='channel';
UPDATE participation.issues SET state='confirmed', blocking=true WHERE id=(SELECT min(id) FROM participation.issues);
SQL
fingerprints() {
  "$compose" exec -T -u postgres db psql -XqAt -v ON_ERROR_STOP=1 -U operator -d participation <<'SQL'
SELECT format('SELECT %L, md5(coalesce(string_agg(row_to_json(t)::text, E''\n'' ORDER BY row_to_json(t)::text), '''')) FROM %I.%I t',
  tablename, schemaname, tablename)
FROM pg_tables WHERE schemaname='participation' ORDER BY tablename
\gexec
SQL
}
fingerprints > "$work/before"
copy=$(scripts/infra-backup.sh)
grep -Fx 'issues|3' "$copy/counts"
for table in archive erased events limits; do grep -Fx "$table|1" "$copy/counts"; done
# Cô lập probe và dung lượng ổ đĩa, chỉ kiểm tra cảnh báo bản sao.
(
  curl() { printf 200; }
  df() { printf 'header\nvolume 1 0 1 0%% /\n'; }
  export -f curl df
  export METRICS_LOG=/dev/null
  touch "$BACKUP_DIR/.purged"
  mv "$copy" "$BACKUP_DIR/.pending.test"
  if scripts/infra-monitor.sh 2> "$work/alert"; then exit 1; fi
  grep -Fq 'Thiếu bản sao trong 14 giờ' "$work/alert"
  mv "$BACKUP_DIR/.pending.test" "$copy"
  scripts/infra-monitor.sh
)
start=$SECONDS
if ! restored=$(scripts/infra-restore.sh "$copy" 2> "$work/restore.log"); then
  cat "$work/restore.log" >&2
  exit 1
fi
[[ $restored =~ ^toeic-restore-[a-f0-9]{20}$ ]]
INFRA_PROJECT="$restored" fingerprints > "$work/after"
diff -u "$work/before" "$work/after"
INFRA_PROJECT="$restored" "$compose" exec -T -u postgres db psql -XAt -v ON_ERROR_STOP=1 -U operator -d participation \
  -c "SELECT count(*) FROM participation.issues WHERE kind='technical'" | grep -Fx 3
INFRA_PROJECT="$restored" "$compose" exec -T -u postgres db psql -XAt -v ON_ERROR_STOP=1 -U learner_api -d participation \
  -c "SELECT count(state) FROM participation.issues WHERE state='open'" | grep -Fx 2
# Sequence và quyền ghi cũng phải dùng được sau pg_restore. Hoàn tác bản ghi thử.
INFRA_PROJECT="$restored" "$compose" exec -T -u postgres db psql -X -v ON_ERROR_STOP=1 -U learner_api -d participation <<'SQL'
BEGIN;
INSERT INTO participation.issues (request_id, cohort, lesson_id, version, kind)
VALUES (gen_random_uuid(), 'internal', '01', 1, 'technical');
ROLLBACK;
SQL
cat "$copy/counts"
echo "Đã khôi phục, đối chiếu số dòng và nội dung cả 5 bảng có dữ liệu trong $((SECONDS - start)) giây."
printf x >> "$copy/data.dump"
if scripts/infra-restore.sh "$copy"; then exit 1; fi
echo 'Đã chặn bản sao sai mã băm.'
