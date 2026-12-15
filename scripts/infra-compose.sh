#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
# Không nạp .env của máy phát triển, kể cả khi được export từ shell.
unset POSTGRES_PASSWORD OPS_PASSWORD APP_PASSWORD REVIEW_SECRET SITE_URL CONTACT_EMAIL IMAGE_TAG COHORT ANALYTICS_ENABLED ANKI_ENABLED DISABLED_CARD_IDS
exec docker compose --env-file "${INFRA_ENV_FILE:-/etc/toeic4self/production.env}" \
  -p "${INFRA_PROJECT:-toeic4self-production}" -f "$root/compose.production.yaml" "$@"
