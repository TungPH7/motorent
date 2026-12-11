#!/usr/bin/env bash
# Checks the production compose file: every service caps its Docker logs, so a long-running VPS never
# fills its disk with json-file logs. Run: bash infra/scripts/tests/compose.test.sh
set -euo pipefail

INFRA="$(cd "$(dirname "$0")/../.." && pwd)"
readonly INFRA

config="$(ENV_FILE="$INFRA/env.production.example" IMAGE_REGISTRY=test IMAGE_TAG=test \
  docker compose -f "$INFRA/compose.yaml" --profile tools config --format json)"

node "$(dirname "$0")/check-compose-logging.mjs" "$config"
