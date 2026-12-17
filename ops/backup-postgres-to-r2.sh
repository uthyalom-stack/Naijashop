#!/usr/bin/env bash
set -euo pipefail

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

: "${POSTGRES_USER:?Set POSTGRES_USER}"
: "${POSTGRES_DB:?Set POSTGRES_DB}"
: "${R2_ACCOUNT_ID:?Set R2_ACCOUNT_ID}"
: "${R2_ACCESS_KEY_ID:?Set R2_ACCESS_KEY_ID}"
: "${R2_SECRET_ACCESS_KEY:?Set R2_SECRET_ACCESS_KEY}"
: "${R2_PRIVATE_BUCKET:?Set R2_PRIVATE_BUCKET}"
: "${BACKUP_AGE_RECIPIENT:?Set BACKUP_AGE_RECIPIENT}"
command -v age >/dev/null || { echo "Install age before running backups." >&2; exit 1; }
command -v docker >/dev/null || { echo "Docker is required." >&2; exit 1; }

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
object_key="backups/naijashop-${stamp}.sql.gz.age"
endpoint="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"

docker compose exec -T db pg_dump --no-owner --no-privileges -U "$POSTGRES_USER" "$POSTGRES_DB" \
  | gzip -9 \
  | age -r "$BACKUP_AGE_RECIPIENT" \
  | docker run --rm -i \
      -e AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
      -e AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
      -e AWS_DEFAULT_REGION=auto \
      amazon/aws-cli:2 s3 cp - "s3://${R2_PRIVATE_BUCKET}/${object_key}" \
        --endpoint-url "$endpoint" --region auto

echo "Encrypted backup uploaded: s3://${R2_PRIVATE_BUCKET}/${object_key}"
