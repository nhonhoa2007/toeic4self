#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
base=${BACKUP_DIR:-/var/backups/toeic4self}
mkdir -p "$base"
case "${1:-}" in
  purge)
    # Không gửi kết quả truy vấn hay chuỗi kết nối qua thư cảnh báo.
    if ! timeout 10m scripts/infra-compose.sh run --rm --no-deps --pull never -T ops purge >/dev/null 2>&1; then
      echo 'toeic4self ops purge thất bại' >&2
      exit 1
    fi
    touch "$base/.purged"
    ;;
  backup)
    if ! timeout 30m scripts/infra-backup.sh >/dev/null 2>&1; then
      echo 'toeic4self sao lưu thất bại' >&2
      exit 1
    fi
    # Chỉ xóa tệp do backup tạo, trong thư mục có tên UTC đúng định dạng.
    find "$base" -regextype posix-extended -mindepth 2 -maxdepth 2 -type f -mtime +6 \
      -regex '.*/[0-9]{8}T[0-9]{6}Z/(data.dump|counts|SHA256SUMS)' -delete
    find "$base" -regextype posix-extended -mindepth 1 -maxdepth 1 -type d -empty \
      -regex '.*/[0-9]{8}T[0-9]{6}Z' -delete
    ;;
  *) echo 'Chọn purge hoặc backup' >&2; exit 2 ;;
esac
