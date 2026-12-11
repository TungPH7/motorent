#!/usr/bin/env bash
# Checks the production compose file: every service caps its Docker logs, so a long-running VPS never
# fills its disk with json-file logs. Run: bash infra/scripts/tests/compose.test.sh
set -euo pipefail

INFRA="$(cd "$(dirname "$0")/../.." && pwd)"
readonly INFRA

config="$(ENV_FILE="$INFRA/env.production.example" IMAGE_REGISTRY=test IMAGE_TAG=test \
  docker compose -f "$INFRA/compose.yaml" --profile tools config --format json)"

node -e '
  const services = Object.entries(JSON.parse(process.argv[1]).services);
  const uncapped = services
    .filter(([, s]) => !(s.logging?.driver === "json-file" && s.logging.options?.["max-size"] && s.logging.options?.["max-file"]))
    .map(([name]) => name);
  if (uncapped.length > 0) {
    console.error(`FAIL logs not capped: ${uncapped.join(", ")}`);
    process.exit(1);
  }
  console.log(`ok   logs capped for ${services.map(([name]) => name).join(", ")}`);
' "$config"
