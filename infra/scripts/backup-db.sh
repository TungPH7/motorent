#!/usr/bin/env bash
# Dumps the Motorent database (pg_dump -Fc) and uploads it, encrypted at rest, to
#   s3://$BACKUP_BUCKET/db/motorent-<UTC yyyymmddTHHMMSSZ>-<label>.dump
# Usage: backup-db.sh <label>   (e.g. nightly, manual, pre-<sha>). Exits non-zero if any step fails.
set -euo pipefail

readonly LABEL="${1:?usage: backup-db.sh <label>}"
if [[ ! "$LABEL" =~ ^[A-Za-z0-9._-]{1,64}$ ]]; then
  echo "backup: invalid label '$LABEL'" >&2
  exit 2
fi

readonly ROOT=/opt/motorent
readonly AWS_CLI_IMAGE=amazon/aws-cli:2.43.5
readonly COMPOSE_PROJECT="${COMPOSE_PROJECT:-motorent}"

set -a
# shellcheck source=/dev/null
source "${ENV_FILE:-$ROOT/.env.production}"
# AWS keys live in their own file, so the app containers never receive them.
# shellcheck source=/dev/null
source "${BACKUP_ENV_FILE:-$ROOT/.env.backup}"
set +a
: "${POSTGRES_USER:?}" "${POSTGRES_DB:?}"
: "${BACKUP_BUCKET:?}" "${AWS_ACCESS_KEY_ID:?}" "${AWS_SECRET_ACCESS_KEY:?}" "${AWS_REGION:?}"

POSTGRES_CONTAINER="$(docker ps --quiet \
  --filter "label=com.docker.compose.project=$COMPOSE_PROJECT" \
  --filter label=com.docker.compose.service=postgres)"
if [ -z "$POSTGRES_CONTAINER" ]; then
  echo "backup: the postgres container of project $COMPOSE_PROJECT is not running" >&2
  exit 1
fi

WORK="$(mktemp -d)"
readonly WORK
trap 'rm -rf "$WORK"' EXIT

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
readonly KEY="db/motorent-$STAMP-$LABEL.dump"

docker exec "$POSTGRES_CONTAINER" pg_dump --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --format custom >"$WORK/db.dump"
if [ ! -s "$WORK/db.dump" ]; then
  echo "backup: pg_dump wrote nothing" >&2
  exit 1
fi

# AWS_ENDPOINT_URL is optional: set it only to test against an S3-compatible store on a dev machine.
docker run --rm --volume "$WORK:/backup:ro" \
  --env AWS_ACCESS_KEY_ID --env AWS_SECRET_ACCESS_KEY --env AWS_REGION --env AWS_ENDPOINT_URL \
  "$AWS_CLI_IMAGE" s3 cp /backup/db.dump "s3://$BACKUP_BUCKET/$KEY" --sse AES256 --only-show-errors

BYTES="$(wc -c <"$WORK/db.dump" | tr -d ' ')"
readonly BYTES
# Record the run in the database: A2 tells the owner when no backup arrived for 26 hours.
# The deploy that brings the table backs up before its migration: skip the record that once.
HAS_RUNS_TABLE="$(docker exec "$POSTGRES_CONTAINER" psql --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" -tAc "SELECT to_regclass('public.backup_runs') IS NOT NULL")"
if [ "$HAS_RUNS_TABLE" = "t" ]; then
  docker exec -i "$POSTGRES_CONTAINER" psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    --quiet -v ON_ERROR_STOP=1 -v label="$LABEL" -v key="$KEY" -v bytes="$BYTES" <<'SQL'
INSERT INTO backup_runs (label, object_key, bytes) VALUES (:'label', :'key', :bytes);
SQL
fi
echo "backup: s3://$BACKUP_BUCKET/$KEY ($BYTES bytes)"
