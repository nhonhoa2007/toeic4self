#!/usr/bin/env bash
# Chỉ dùng trong diễn tập cách ly của test-release.sh.
set -euo pipefail
web=$1
domain=$2
tls=$3
[[ $web =~ ^[0-9a-f]{64}$ && $INFRA_PROJECT =~ ^chamtu-test-[0-9a-f]{16}$ ]]
[[ $(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$web") == "$INFRA_PROJECT" ]]
mkdir -m 700 "$tls"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj "/CN=$domain" -addext "subjectAltName=DNS:$domain" \
  -out "$tls/fullchain.pem" -keyout "$tls/privkey.pem" 2>/dev/null
# Dùng loopback chung với web thử. Không xuất cổng HTTPS trên máy chủ.
docker run --rm --network "container:$web" -e "DOMAIN=$domain" \
  -v "$tls:/etc/toeic4self/tls:ro" -v "$PWD/deploy/nginx.conf:/etc/nginx/conf.d/default.conf:ro" \
  --entrypoint sh nginx:stable-alpine -eu -c '
    nginx
    fetch_local() {
      curl --noproxy "*" --resolve "$DOMAIN:443:127.0.0.1" --max-time 10 \
        --cacert /etc/toeic4self/tls/fullchain.pem -sS "$@"
    }
    fetch_local --retry 3 --retry-connrefused -f -D /tmp/headers -o /tmp/page "https://$DOMAIN/bai/01"
    grep -Fq "href=\"https://$DOMAIN/bai/01\"" /tmp/page
    grep -Fq "TEST 01" /tmp/page
    grep -iq "^strict-transport-security: max-age=" /tmp/headers
    grep -iq "^content-security-policy:" /tmp/headers
    grep -iq "^x-frame-options: DENY" /tmp/headers
    grep -iq "^referrer-policy: no-referrer" /tmp/headers
    if grep -iq "^x-powered-by:" /tmp/headers; then exit 1; fi
    test "$(fetch_local -o /dev/null -w "%{http_code}" "https://$DOMAIN/api/ready")" = 404
    echo "HTTPS cục bộ đạt với $DOMAIN, chứng chỉ tạm, trang bài 01 và tiêu đề HTTP."
  '
