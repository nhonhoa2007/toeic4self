#!/bin/sh
# Chạy dưới tài khoản postgres trong container DB.
set -eu
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
# Giữ cùng ảnh chụp MVCC cho các số đếm và pg_dump khi có người đang ghi.
psql -XqAt -U operator -d participation -v ON_ERROR_STOP=1 > counts <<'SQL'
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SELECT pg_export_snapshot() AS snapshot \gset
\setenv SNAPSHOT :snapshot
\i /opt/database/counts.sql
\! pg_dump -U operator -d participation -n participation -Fc --snapshot="$SNAPSHOT" -f tmp.dump && mv tmp.dump data.dump
COMMIT;
SQL
test -s counts && test -s data.dump || exit 1
pg_restore -l data.dump >/dev/null
tar -cf - counts data.dump
