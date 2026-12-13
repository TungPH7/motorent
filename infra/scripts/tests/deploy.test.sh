#!/usr/bin/env bash
# Tests deploy.sh against a fake /opt/motorent and a fake `docker` that records its calls.
# Run: bash infra/scripts/tests/deploy.test.sh
set -euo pipefail

SCRIPTS="$(cd "$(dirname "$0")/.." && pwd)"
readonly SCRIPTS
readonly REGISTRY=ghcr.io/example
readonly PREV=1111111111111111111111111111111111111111
readonly SHA=2222222222222222222222222222222222222222
readonly OLD=0000000000000000000000000000000000000000
failures=0

# A fresh fake root with the previous release, the new one, and a `docker` on PATH.
setup() {
  ROOT="$(mktemp -d)"
  export MOTORENT_ROOT="$ROOT" CALLS="$ROOT/calls"
  mkdir -p "$ROOT/bin" "$ROOT/fakebin" "$ROOT/releases/$PREV/infra" "$ROOT/releases/$SHA/infra/scripts"
  touch "$ROOT/releases/$PREV/infra/compose.yaml" "$ROOT/releases/$SHA/infra/compose.yaml" "$CALLS"
  cp "$SCRIPTS/deploy.sh" "$SCRIPTS/remote-entry.sh" "$ROOT/releases/$SHA/infra/scripts/"
  printf '#!/usr/bin/env bash\nexit 0\n' >"$ROOT/releases/$SHA/infra/scripts/backup-db.sh"
  cat >"$ROOT/releases/$SHA/infra/scripts/smoke.sh" <<'STUB'
#!/usr/bin/env bash
exit "${SMOKE_EXIT:-0}"
STUB
  chmod +x "$ROOT/releases/$SHA/infra/scripts/"*.sh
  printf 'IMAGE_REGISTRY=%s\n' "$REGISTRY" >"$ROOT/.env.production"
  echo "$PREV" >"$ROOT/current-tag"
  cat >"$ROOT/fakebin/docker" <<FAKE
#!/usr/bin/env bash
echo "IMAGE_TAG=\${IMAGE_TAG:-} \$*" >>"$CALLS"
case "\$*" in
  "image ls"*)
    printf '%s\n' $REGISTRY/motorent-api:$OLD $REGISTRY/motorent-api:$PREV $REGISTRY/motorent-api:$SHA \
      $REGISTRY/motorent-api-migrate:$OLD $REGISTRY/motorent-admin:$OLD $REGISTRY/motorent-admin:$SHA \
      $REGISTRY/motorent-web:$OLD $REGISTRY/motorent-web:$PREV ;;
  *"up -d --wait api admin web"*)
    [ "\${IMAGE_TAG:-}" = "$SHA" ] && [ "\${FAIL_UP:-0}" = 1 ] && exit 1 ;;
esac
exit 0
FAKE
  chmod +x "$ROOT/fakebin/docker"
  export PATH="$ROOT/fakebin:$PATH"
}

run_deploy() { "$ROOT/releases/$SHA/infra/scripts/deploy.sh" "$SHA" >/dev/null 2>&1; }

check() {
  local name="$1" condition="$2"
  if eval "$condition"; then
    echo "ok   $name"
  else
    echo "FAIL $name"
    sed 's/^/     /' "$CALLS"
    failures=$((failures + 1))
  fi
}

called() { grep -qF -- "$1" "$CALLS"; }

# --- a failed start rolls back with the previous release's own compose file ---
( setup
  set +e; FAIL_UP=1 run_deploy; status=$?; set -e
  check "a failed start exits non-zero" "[ $status -ne 0 ]"
  check "a failed start rolls back with the previous compose file" \
    "called 'IMAGE_TAG=$PREV compose -p motorent -f $ROOT/releases/$PREV/infra/compose.yaml up -d --wait --remove-orphans'"
  check "a failed start keeps current-tag" "[ \"\$(cat $ROOT/current-tag)\" = $PREV ]"
  rm -rf "$ROOT" ) || failures=$((failures + 1))

# --- a failed smoke test rolls back the same way ---
( setup
  set +e; SMOKE_EXIT=1 run_deploy; status=$?; set -e
  check "a failed smoke test exits non-zero" "[ $status -ne 0 ]"
  check "a failed smoke test rolls back with the previous compose file" \
    "called 'IMAGE_TAG=$PREV compose -p motorent -f $ROOT/releases/$PREV/infra/compose.yaml up -d --wait --remove-orphans'"
  rm -rf "$ROOT" ) || failures=$((failures + 1))

# --- web is pulled and started with api and admin, and rolled back with them ---
( setup
  run_deploy
  check "pulls web with api, admin and migrate" "called 'IMAGE_TAG=$SHA compose -p motorent -f $ROOT/releases/$SHA/infra/compose.yaml --profile tools pull api admin web migrate'"
  check "starts web with api and admin" "called 'IMAGE_TAG=$SHA compose -p motorent -f $ROOT/releases/$SHA/infra/compose.yaml up -d --wait api admin web'"
  rm -rf "$ROOT" ) || failures=$((failures + 1))

( setup
  set +e; FAIL_UP=1 run_deploy; set -e
  # The whole previous stack, web included when it had one; a web it did not have is removed.
  check "rolls web back too" "called 'IMAGE_TAG=$PREV compose -p motorent -f $ROOT/releases/$PREV/infra/compose.yaml up -d --wait --remove-orphans'"
  check "does not start the previous release service by service" "! grep -F 'IMAGE_TAG=$PREV' '$CALLS' | grep -qF 'up -d --wait api'"
  rm -rf "$ROOT" ) || failures=$((failures + 1))

# --- a good deploy removes only our images older than the rollback target ---
( setup
  run_deploy
  check "a good deploy moves current-tag" "[ \"\$(cat $ROOT/current-tag)\" = $SHA ]"
  check "old api image removed" "called 'image rm $REGISTRY/motorent-api:$OLD'"
  check "old migrate image removed" "called 'image rm $REGISTRY/motorent-api-migrate:$OLD'"
  check "old admin image removed" "called 'image rm $REGISTRY/motorent-admin:$OLD'"
  check "old web image removed" "called 'image rm $REGISTRY/motorent-web:$OLD'"
  check "rollback images kept" "! grep -E 'image rm .*:($PREV|$SHA)' '$CALLS' >/dev/null"
  check "only our images are listed" "called 'image ls --filter reference=$REGISTRY/motorent-*'"
  rm -rf "$ROOT" ) || failures=$((failures + 1))

if [ "$failures" -ne 0 ]; then
  echo "$failures group(s) failed" >&2
  exit 1
fi
