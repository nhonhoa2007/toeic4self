#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Nhật ký thử cách ly, bỏ dữ liệu cũ và kiểm tra chính xác biên 5%.
{
  echo '1 503 1.500 grade'
  echo '999 200 1.000 grade'
  for i in {1..19}; do echo '999 200 0.005 grade'; done
} | awk -v now=1000 -f deploy/metrics.awk
if printf '%s\n' '999 500 2.000 grade' | awk -v now=1000 -f deploy/metrics.awk; then exit 1; fi
if [[ ${1:-} == --metrics-only ]]; then exit 0; fi
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=nhonhoadev.id.vn -addext subjectAltName=DNS:nhonhoadev.id.vn \
  -out "$work/fullchain.pem" -keyout "$work/privkey.pem" 2>/dev/null
docker run --rm --network none -v "$work:/etc/toeic4self/tls:ro" \
  -v "$PWD/deploy/nginx.conf:/etc/nginx/conf.d/default.conf:ro" \
  --entrypoint nginx nginx:stable-alpine -t
