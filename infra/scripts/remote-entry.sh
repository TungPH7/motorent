#!/usr/bin/env bash
# Forced command of the GitHub Actions deploy key (~motorent/.ssh/authorized_keys):
#   command="/opt/motorent/bin/remote-entry.sh",no-port-forwarding,no-agent-forwarding,no-pty,no-X11-forwarding <key>
# Accepts only "deploy <40-hex sha> <github actor>". Stdin: first line is the job's GITHUB_TOKEN
# (packages: read), the rest is a tar.gz of infra/. The token is used for this run only.
set -euo pipefail

readonly ROOT=/opt/motorent
readonly COMMAND_PATTERN='^deploy ([0-9a-f]{40}) ([A-Za-z0-9-]{1,39})$'

if [[ ! "${SSH_ORIGINAL_COMMAND:-}" =~ $COMMAND_PATTERN ]]; then
  echo "remote-entry: refused; the only command is 'deploy <sha> <actor>'" >&2
  exit 2
fi
readonly SHA="${BASH_REMATCH[1]}"
readonly ACTOR="${BASH_REMATCH[2]}"

# bash reads a pipe byte by byte, so the tar stream after the first line stays on stdin.
TOKEN=''
IFS= read -r TOKEN || true
if [ -z "$TOKEN" ]; then
  echo "remote-entry: refused; no registry token on stdin" >&2
  exit 2
fi

readonly RELEASE="$ROOT/releases/$SHA"
rm -rf "$RELEASE"
mkdir -p "$RELEASE"
tar -xzf - -C "$RELEASE" --no-same-owner
if [ ! -f "$RELEASE/infra/compose.yaml" ] || [ ! -x "$RELEASE/infra/scripts/deploy.sh" ]; then
  echo "remote-entry: the archive has no infra/compose.yaml or infra/scripts/deploy.sh" >&2
  exit 2
fi

# Registry credentials live in a private, throw-away Docker config, removed even when the deploy fails.
DOCKER_CONFIG="$(mktemp -d)"
export DOCKER_CONFIG
cleanup() {
  docker logout ghcr.io >/dev/null 2>&1 || true
  rm -rf "$DOCKER_CONFIG"
}
trap cleanup EXIT

printf '%s\n' "$TOKEN" | docker login ghcr.io --username "$ACTOR" --password-stdin >/dev/null
TOKEN=''

"$RELEASE/infra/scripts/deploy.sh" "$SHA"
