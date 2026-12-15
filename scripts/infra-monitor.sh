#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
status=0
alert() { echo "toeic4self $1" >&2; status=1; }
for endpoint in health ready; do
  code=$(curl -s --max-time 5 -o /dev/null -w '%{http_code}' "http://127.0.0.1:3000/api/$endpoint") || code=000
  [[ $code == 200 ]] || alert "$endpoint HTTP $code"
done
base=${BACKUP_DIR:-/var/backups/toeic4self}
# Chỉ tính bản đã đổi tên khỏi .pending và còn đủ dữ liệu để khôi phục.
recent=$(find "$base" -regextype posix-extended -mindepth 2 -maxdepth 2 -type f \
  -regex '.*/[0-9]{8}T[0-9]{6}Z/SHA256SUMS' -size +0c -mmin -840 \
  -execdir test -s counts \; -execdir test -s data.dump \; -print -quit) || recent=''
[[ -n $recent ]] || alert 'Thiếu bản sao trong 14 giờ'
[[ -n $(find "$base" -maxdepth 1 -type f -name .purged -mmin -120 -print -quit) ]] || alert 'Chưa dọn dữ liệu trong 2 giờ'
for path in "$base" /var/lib/docker; do
  if ! df -P "$path" | awk 'NR == 2 {sub(/%$/, "", $5); exit ($5+0 >= 85)}'; then
    alert "Kiểm tra ổ đĩa $path (ngưỡng 85%)"
  fi
done
metrics=${METRICS_LOG:-/var/log/nginx/toeic-metrics.log}
LC_ALL=C awk -v now="$(date +%s)" -f deploy/metrics.awk "$metrics" || alert 'Kiểm tra log HTTPS'
exit "$status"
