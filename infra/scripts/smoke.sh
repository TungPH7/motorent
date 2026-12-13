#!/usr/bin/env bash
# Smoke test of a running stack, from inside the edge network (where the Caddy in front sees it):
# api ready, A2 served, /api proxied by the admin container to the api, and A1 rendering English.
set -euo pipefail

readonly NETWORK="${EDGE_NETWORK:-motorent-edge}"
readonly CURL_IMAGE=curlimages/curl:8.23.0
readonly ATTEMPTS=5
readonly DELAY_SECONDS=3
readonly TIMEOUT_SECONDS=10

# Prints the body, a newline, then the HTTP status.
fetch() {
  docker run --rm --network "$NETWORK" "$CURL_IMAGE" \
    --silent --show-error --max-time "$TIMEOUT_SECONDS" --write-out '\n%{http_code}' "$1"
}

# check <url> <expected status> [text the body must contain]
check() {
  local url="$1" expected="$2" needle="${3:-}" out status body attempt
  for ((attempt = 1; attempt <= ATTEMPTS; attempt++)); do
    if out="$(fetch "$url" 2>&1)"; then
      status="${out##*$'\n'}"
      body="${out%$'\n'*}"
      if [ "$status" = "$expected" ] && [[ -z "$needle" || "$body" == *"$needle"* ]]; then
        echo "smoke: ok $url ($status)"
        return 0
      fi
      echo "smoke: $url returned $status, expected $expected${needle:+ with $needle} (attempt $attempt)" >&2
    else
      echo "smoke: cannot reach $url (attempt $attempt): ${out##*$'\n'}" >&2
    fi
    sleep "$DELAY_SECONDS"
  done
  return 1
}

check http://motorent-api:3000/health/ready 200
check http://motorent-admin:8080/ 200 'id="root"'
check http://motorent-admin:8080/api/v1/auth/me 401 '"code":"AUTH_REQUIRED"'
check http://motorent-web:3000/en 200 'lang="en"'
