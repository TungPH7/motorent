#!/usr/bin/env bash
# Proves a backup can be restored: downloads it, restores it into a throw-away Postgres with no
# network, and prints the row counts. Touches nothing of the running stack.
# Usage: restore-check.sh <s3-key>   (e.g. db/motorent-20261213T200000Z-nightly.dump)
set -euo pipefail

readonly KEY="${1:?usage: restore-check.sh <s3-key>}"
if [[ ! "$KEY" =~ ^db/motorent-[0-9]{8}T[0-9]{6}Z-[A-Za-z0-9._-]{1,64}\.dump$ ]]; then
  echo "restore-check: '$KEY' is not a Motorent backup key" >&2
  exit 2
fi

readonly ROOT=/opt/motorent
readonly AWS_CLI_IMAGE=amazon/aws-cli:2.43.5
readonly POSTGRES_IMAGE=postgres:17-alpine
readonly READY_ATTEMPTS=30
readonly CHECK_DB=restore_check

set -a
# shellcheck source=/dev/null
source "${BACKUP_ENV_FILE:-$ROOT/.env.backup}"
set +a
: "${BACKUP_BUCKET:?}" "${AWS_ACCESS_KEY_ID:?}" "${AWS_SECRET_ACCESS_KEY:?}" "${AWS_REGION:?}"

WORK="$(mktemp -d)"
readonly WORK
readonly CONTAINER="motorent-restore-check-$$"
cleanup() {
  docker rm --force "$CONTAINER" >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT

# The dump is opened by the containers below, which do not run as this user.
chmod 755 "$WORK"

docker run --rm --volume "$WORK:/backup" \
  --env AWS_ACCESS_KEY_ID --env AWS_SECRET_ACCESS_KEY --env AWS_REGION --env AWS_ENDPOINT_URL \
  "$AWS_CLI_IMAGE" s3 cp "s3://$BACKUP_BUCKET/$KEY" /backup/db.dump --only-show-errors

# No network at all: nothing can reach this copy of the data.
docker run --detach --name "$CONTAINER" --network none \
  --env POSTGRES_HOST_AUTH_METHOD=trust --env POSTGRES_DB="$CHECK_DB" \
  --volume "$WORK:/backup:ro" "$POSTGRES_IMAGE" >/dev/null

# TCP on 127.0.0.1 answers only once the init phase is over (its temporary server has no TCP).
for ((attempt = 1; ; attempt++)); do
  if docker exec "$CONTAINER" pg_isready --host 127.0.0.1 --username postgres --quiet; then
    break
  fi
  if ((attempt >= READY_ATTEMPTS)); then
    echo "restore-check: the throw-away Postgres did not start" >&2
    exit 1
  fi
  sleep 1
done

docker exec "$CONTAINER" pg_restore --username postgres --dbname "$CHECK_DB" \
  --no-owner --no-privileges --exit-on-error /backup/db.dump

echo "restore-check: $KEY restored; row counts:"
docker exec "$CONTAINER" psql --username postgres --dbname "$CHECK_DB" --no-align --tuples-only \
  --field-separator ' ' --command "
    SELECT 'users', count(*) FROM users
    UNION ALL SELECT 'sessions', count(*) FROM sessions
    UNION ALL SELECT 'audit_logs', count(*) FROM audit_logs"
