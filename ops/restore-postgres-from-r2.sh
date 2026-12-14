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
: "${BACKUP_AGE_IDENTITY:?Set BACKUP_AGE_IDENTITY to the private age key file}"
: "${BACKUP_OBJECT_KEY:?Set BACKUP_OBJECT_KEY, e.g. backups/naijashop-20261214T120000Z.sql.gz.age}"
: "${RESTORE_DATABASE:?Set RESTORE_DATABASE to a separate, isolated database name}"
command -v age >/dev/null || { echo "Install age before restoring." >&2; exit 1; }
if [[ "$RESTORE_DATABASE" == "$POSTGRES_DB" ]]; then
  echo "Refusing to restore over the configured application database." >&2
  exit 1
fi
if [[ ! -f "$BACKUP_AGE_IDENTITY" ]]; then
  echo "Age identity file not found." >&2
  exit 1
fi

endpoint="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
docker compose exec -T db createdb -U "$POSTGRES_USER" "$RESTORE_DATABASE" 2>/dev/null || {
  echo "Could not create restore database. It may already exist; inspect it before continuing." >&2
  exit 1
}

docker run --rm -i \
  -e AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
  -e AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
  -e AWS_DEFAULT_REGION=auto \
  amazon/aws-cli:2 s3 cp "s3://${R2_PRIVATE_BUCKET}/${BACKUP_OBJECT_KEY}" - \
    --endpoint-url "$endpoint" --region auto \
  | age -d -i "$BACKUP_AGE_IDENTITY" \
  | gzip -dc \
  | docker compose exec -T db psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$RESTORE_DATABASE"

echo "Restore completed into isolated database: $RESTORE_DATABASE"
