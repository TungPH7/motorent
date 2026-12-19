#!/usr/bin/env bash
# Captures the screenshots of the acceptance guide (docs/nghiem-thu) from a throwaway local stack:
# an empty database, fresh random secrets, made-up data. See README.md.
# Usage: bash tools/nghiem-thu/run.sh [--build]   capture (--build: build the images from source first)
#        bash tools/nghiem-thu/run.sh stop         stop the stack, keep its data
#        bash tools/nghiem-thu/run.sh down         remove the stack and its data
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../.."

out="$here/.out"
secrets="$out/secrets"
export ENV_FILE="$secrets/stack.env" IMAGE_REGISTRY=local IMAGE_TAG=guide
compose=(docker compose -p motorent-guide -f infra/compose.yaml -f infra/compose.local.yaml)
mkdir -p "$secrets"
# Compose reads the env file even to build or stop. Until the reset below writes the real one, as
# on a fresh clone, the example will do: building and stopping use none of its values.
[ -f "$ENV_FILE" ] || cp infra/env.local.example "$ENV_FILE"

# Runs a noisy command; shows its output only if it fails.
quiet() { "$@" >"$out/last.log" 2>&1 || { cat "$out/last.log"; return 1; }; }
random() { node -e "process.stdout.write(require('node:crypto').randomBytes(24).toString('hex'))"; }

case "${1:-}" in
  stop)
    "${compose[@]}" stop
    exit 0
    ;;
  down)
    "${compose[@]}" down -v --remove-orphans
    exit 0
    ;;
  --build)
    echo "== build the images from source"
    "${compose[@]}" --profile tools build
    ;;
  '') ;;
  *)
    echo "Unknown argument: $1 (see the top of $0)" >&2
    exit 2
    ;;
esac

for image in api api-migrate admin web; do
  docker image inspect "$IMAGE_REGISTRY/motorent-$image:$IMAGE_TAG" >/dev/null 2>&1 || {
    echo "No image $IMAGE_REGISTRY/motorent-$image:$IMAGE_TAG: run again with --build" >&2
    exit 1
  }
done

echo "== reset the stack: empty database, new secrets"
# The stack only listens on 127.0.0.1 and holds made-up data; the secrets stay in .out/ (git-ignored).
postgres_password="$(random)"
sed -e "s/change-me-to-a-long-random-string-of-32-plus-chars/$(random)/" \
  -e "s/change-me/$postgres_password/g" infra/env.local.example >"$ENV_FILE"
random >"$secrets/owner-password"
random >"$secrets/staff-password"
rm -rf "$out/raw"
# infra/compose.yaml joins the edge network that Caddy shares on the VPS; here it only has to exist.
edge="${EDGE_NETWORK:-motorent-edge}"
docker network inspect "$edge" >/dev/null 2>&1 || quiet docker network create "$edge"
quiet "${compose[@]}" down -v --remove-orphans
quiet "${compose[@]}" up -d --wait postgres
quiet "${compose[@]}" run --rm migrate
OWNER_PASSWORD="$(cat "$secrets/owner-password")" quiet "${compose[@]}" run --rm \
  -e OWNER_USERNAME=chu -e OWNER_DISPLAY_NAME="Chủ tiệm" -e OWNER_PASSWORD \
  migrate pnpm user:create-owner
quiet "${compose[@]}" up -d --wait api admin web

echo "== made-up photos"
quiet node "$here/make-photos.mjs"

# The parts run in order: each one works on the data the ones before it made.
for part in "$here"/part*.mjs; do
  echo "== $(basename "$part")"
  node "$part"
done

count="$(find "$out/raw" -name '*.png' | wc -l)"
echo "== $count screenshots in tools/nghiem-thu/.out/raw"
echo "Next: node tools/nghiem-thu/to-webp.mjs   (writes docs/nghiem-thu/anh)"
echo "The stack stays up: A2 on http://127.0.0.1:8080 (chu, password in .out/secrets/owner-password)."
echo "Stop it: bash tools/nghiem-thu/run.sh stop"
