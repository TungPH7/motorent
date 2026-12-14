#!/usr/bin/env bash
# Checks the CI workflow: every report CI uploads on failure really holds its files.
# Run: bash infra/scripts/tests/ci.test.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
readonly ROOT

node "$(dirname "$0")/check-ci-artifacts.mjs" "$ROOT/.github/workflows/ci.yml"
