#!/usr/bin/env bash
# Deploys one release: back up, migrate, start, smoke-test, and roll back to the previous images on failure.
# Order of the steps is the one of spec §6.2. Called by remote-entry.sh with the release's own copy.
set -euo pipefail

readonly SHA="${1:?usage: deploy.sh <sha>}"
readonly ROOT="${MOTORENT_ROOT:-/opt/motorent}" # overridden only by tests/deploy.test.sh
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
# compose_at <infra dir> <image tag> <args…>; compose <image tag> <args…> uses this release's files.
compose_at() { IMAGE_TAG="$2" docker compose -p motorent -f "$1/compose.yaml" "${@:3}"; }
compose() { compose_at "$INFRA" "$@"; }

# The previous release is started whole with its own compose file: this release's file may need things
# the old images do not have (a new variable, a new health check path), and a service the previous
# release did not have (web, the first time) is removed rather than left on the new image.
rollback() {
  if [ -n "$PREV" ]; then
    local prev_infra="$ROOT/releases/$PREV/infra"
    [ -f "$prev_infra/compose.yaml" ] || prev_infra="$INFRA"
    compose_at "$prev_infra" "$PREV" up -d --wait --remove-orphans
    echo "Deploy of $SHA failed; rolled back to $PREV" >&2
  else
    echo "Deploy of $SHA failed; no previous release to roll back to" >&2
  fi
  exit 1
}

log "pulling images"
compose "$SHA" --profile tools pull api admin web migrate
compose "$SHA" up -d --wait postgres

if [ -n "$PREV" ]; then
  log "backing up the database before migrating"
  "$INFRA/scripts/backup-db.sh" "pre-$SHA" # no backup, no migration
fi

log "migrating"
compose "$SHA" run --rm migrate

log "starting api, admin and web"
compose "$SHA" up -d --wait api admin web || rollback

log "smoke test"
"$INFRA/scripts/smoke.sh" || rollback

echo "$SHA" >"$ROOT/current-tag"
ln -sfn "$ROOT/releases/$SHA" "$ROOT/current"
install -m 755 "$INFRA/scripts/remote-entry.sh" "$ROOT/bin/remote-entry.sh"
# Newest first; the release just deployed is the newest, the rollback target the next one.
find "$ROOT/releases" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' |
  sort -rn | tail -n +"$((KEEP_RELEASES + 1))" | cut -d' ' -f2- |
  while IFS= read -r old; do rm -rf "$old"; done
# Only this release and the rollback target stay on disk; older images are still in the registry.
docker image ls --filter "reference=$IMAGE_REGISTRY/motorent-*" --format '{{.Repository}}:{{.Tag}}' |
  while IFS= read -r image; do
    tag="${image##*:}"
    if [ "$tag" != "$SHA" ] && [ "$tag" != "$PREV" ]; then
      docker image rm "$image" >/dev/null || log "could not remove $image"
    fi
  done
log "done"
