#!/usr/bin/env bash
# Deploys one release: back up, migrate, start, smoke-test, and roll back to the previous images on failure.
# Order of the steps is the one of spec §6.2. Called by remote-entry.sh with the release's own copy.
set -euo pipefail

readonly SHA="${1:?usage: deploy.sh <sha>}"
readonly ROOT=/opt/motorent
readonly INFRA="$ROOT/releases/$SHA/infra"
readonly KEEP_RELEASES=5

export ENV_FILE="$ROOT/.env.production"
set -a
# shellcheck source=/dev/null
source "$ENV_FILE"
set +a
: "${IMAGE_REGISTRY:?IMAGE_REGISTRY is missing from $ENV_FILE}"

PREV="$(cat "$ROOT/current-tag" 2>/dev/null || true)"
readonly PREV

log() { printf '%s deploy %s: %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${SHA:0:7}" "$*"; }
compose() { IMAGE_TAG="$1" docker compose -p motorent -f "$INFRA/compose.yaml" "${@:2}"; }

rollback() {
  if [ -n "$PREV" ]; then
    compose "$PREV" up -d --wait api admin
    echo "Deploy of $SHA failed; rolled back to $PREV" >&2
  else
    echo "Deploy of $SHA failed; no previous release to roll back to" >&2
  fi
  exit 1
}

log "pulling images"
compose "$SHA" --profile tools pull api admin migrate
compose "$SHA" up -d --wait postgres

if [ -n "$PREV" ]; then
  log "backing up the database before migrating"
  "$INFRA/scripts/backup-db.sh" "pre-$SHA" # no backup, no migration
fi

log "migrating"
compose "$SHA" run --rm migrate

log "starting api and admin"
compose "$SHA" up -d --wait api admin || rollback

log "smoke test"
"$INFRA/scripts/smoke.sh" || rollback

echo "$SHA" >"$ROOT/current-tag"
ln -sfn "$ROOT/releases/$SHA" "$ROOT/current"
install -m 755 "$INFRA/scripts/remote-entry.sh" "$ROOT/bin/remote-entry.sh"
# Newest first; the release just deployed is the newest, the rollback target the next one.
find "$ROOT/releases" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' |
  sort -rn | tail -n +"$((KEEP_RELEASES + 1))" | cut -d' ' -f2- |
  while IFS= read -r old; do rm -rf "$old"; done
log "done"
