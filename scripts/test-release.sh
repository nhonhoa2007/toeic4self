#!/usr/bin/env bash
# Diễn tập cục bộ. Tách hoàn toàn cấu hình, bài, cơ sở dữ liệu và cổng khỏi máy chủ thật.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
INFRA_PROJECT=chamtu-test-$(openssl rand -hex 8)
work=$(mktemp -d /tmp/chamtu-test.XXXXXXXX)
export INFRA_PROJECT INFRA_ENV_FILE="$work/test.env"
unset POSTGRES_PASSWORD OPS_PASSWORD APP_PASSWORD REVIEW_SECRET SITE_URL CONTACT_EMAIL IMAGE_TAG COHORT ANALYTICS_ENABLED ANKI_ENABLED DISABLED_CARD_IDS
compose=scripts/infra-compose.sh
release_compose() {
  docker compose --env-file "$INFRA_ENV_FILE" -p "$INFRA_PROJECT" -f compose.production.yaml -f "$work/local.yaml" "$@"
}
cleanup_release() {
  local status=$?
  if [[ -f "$work/local.yaml" ]]; then
    release_compose --profile ops down -v || status=1
    docker image rm "toeic4self-web:$INFRA_PROJECT" "toeic4self-ops:$INFRA_PROJECT" >/dev/null || status=1
  fi
  rm -rf -- "$work"
  exit "$status"
}
trap cleanup_release EXIT
for name in POSTGRES_PASSWORD OPS_PASSWORD APP_PASSWORD REVIEW_SECRET; do
  value=$(openssl rand -hex 32)
  printf '%s=%s\n' "$name" "$value"
done > "$INFRA_ENV_FILE"
domain=$(sed -n 's|^SITE_URL=https://||p' .env.production.example)
[[ $domain =~ ^[a-z0-9.-]+$ ]]
printf '%s\n' "SITE_URL=https://$domain" CONTACT_EMAIL=help@test.invalid COHORT=closed ANALYTICS_ENABLED=1 ANKI_ENABLED=1 IMAGE_TAG="$INFRA_PROJECT" >> "$INFRA_ENV_FILE"
fixture=$(TMPDIR="$work" NODE_ENV=test pnpm exec tsx tests/release-fixture.ts)
[[ "$fixture" == "$work/"* && -f "$fixture" ]]
# Thư mục cha vẫn riêng tư, chỉ gắn tệp thử vào container.
chmod 644 "$fixture"
printf '%s\n' 'services:' '  web:' '    ports: !override ["127.0.0.1::3000"]' '    volumes: !override' "      - $fixture:/release/active.json:ro" > "$work/local.yaml"
release_compose --profile ops config --quiet
release_compose --profile ops build web ops
"$compose" up --wait --wait-timeout 90 -d db
scripts/infra-migrate.sh
release_compose up -d --no-build --wait --wait-timeout 90 web
address=$(release_compose port web 3000)
[[ "$address" =~ ^127\.0\.0\.1:([0-9]+)$ ]]
export SMOKE_PORT="${BASH_REMATCH[1]}"
bash tests/infra-https.sh "$(release_compose ps -q web)" "$domain" "$work/tls"
pnpm test:production
pnpm exec tsx tests/browser-release.ts
"$compose" exec -T -u postgres db psql -XAt -U operator -d participation -v ON_ERROR_STOP=1 \
  -c 'SELECT (SELECT count(*) FROM participation.events), (SELECT count(*) FROM participation.erased), (SELECT count(*) FROM participation.issues)' | grep -Fx '0|1|1'
echo 'Đã xác nhận xóa sự kiện, giữ báo lỗi độc lập.'
