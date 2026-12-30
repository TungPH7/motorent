#!/usr/bin/env bash
# Checks the workflows: every report they upload really holds its files, a pull request is checked in
# the parts it touches, and only a merge whose CI passed is deployed.
# Run: bash infra/scripts/tests/ci.test.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
readonly ROOT

readonly SCRIPTS="$ROOT/infra/scripts"
failures=0

for workflow in ci full; do
  node "$(dirname "$0")/check-ci-artifacts.mjs" "$ROOT/.github/workflows/$workflow.yml"
done

# areas <what> <expected web admin api packages e2e> <changed path…>
areas() {
  local what="$1" expected="$2" got
  got="$(printf '%s\n' "${@:3}" | bash "$SCRIPTS/ci-areas.sh" | cut -d= -f2 | paste -sd' ' -)"
  if [ "$got" = "$expected" ]; then
    echo "ok   $what"
  else
    echo "FAIL $what: got $got, expected $expected" >&2
    failures=$((failures + 1))
  fi
}
areas 'A1 alone' 'true false false false ["web"]' apps/web/src/app/page.tsx docs/a.md
areas 'A2 alone' 'false true false false ["admin"]' 'apps/admin/src/a b.tsx'
areas 'the api checks the apps on it too' 'true true true false ["web","admin"]' apps/api/src/main.ts
areas 'a shared package checks all' 'true true true true ["web","admin"]' packages/contracts/src/fleet.ts
areas 'a workflow or an unknown file checks all' 'true true true true ["web","admin"]' .github/workflows/ci.yml
areas 'documents check nothing' 'false false false false []' docs/phases/README.md CLAUDE.md

# passed <what> <expected exit> <head sha of the pull request> <conclusion of its CI>, with a fake gh.
passed() {
  local what="$1" expected="$2" got=0 fake
  fake="$(mktemp -d)"
  cat >"$fake/gh" <<FAKE
#!/usr/bin/env bash
case "\$2" in
  */pulls) echo '$3' ;;
  */commits/$3/check-runs?check_name=CI%20passed) echo '$4' ;;
  *) echo "unexpected: \$*" >&2; exit 9 ;;
esac
FAKE
  chmod +x "$fake/gh"
  PATH="$fake:$PATH" CI_PASSED_DELAY_SECONDS=0 bash "$SCRIPTS/ci-passed.sh" example/repo \
    2222222222222222222222222222222222222222 >/dev/null 2>&1 || got=$?
  rm -rf "$fake"
  if [ "$got" = "$expected" ]; then
    echo "ok   $what"
  else
    echo "FAIL $what: exit $got, expected $expected" >&2
    failures=$((failures + 1))
  fi
}
passed 'a merge whose CI passed is deployed' 0 aaaa1111 success
passed 'a merge whose CI failed is not' 1 aaaa1111 failure
passed 'a merge whose CI never ran is not' 1 aaaa1111 missing
passed 'a push straight to main is not' 1 '' success

exit "$((failures > 0))"
