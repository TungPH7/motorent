#!/usr/bin/env bash
# Checks the production compose file: every service caps its Docker logs, so a long-running VPS never
# fills its disk with json-file logs, and the web service is set up as on the VPS.
# Run: bash infra/scripts/tests/compose.test.sh
set -euo pipefail

INFRA="$(cd "$(dirname "$0")/../.." && pwd)"
readonly INFRA

# deploy.sh exports the env file before calling compose; so does this test, with the example.
set -a
# shellcheck source=/dev/null
source "$INFRA/env.production.example"
set +a

config="$(ENV_FILE="$INFRA/env.production.example" IMAGE_REGISTRY=test IMAGE_TAG=test \
  docker compose -f "$INFRA/compose.yaml" --profile tools config --format json)"

node "$(dirname "$0")/check-compose-logging.mjs" "$config"
node "$(dirname "$0")/check-compose-web.mjs" "$config"
