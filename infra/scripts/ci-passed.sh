#!/usr/bin/env bash
# Lets a commit of main be deployed only when it is the merge of a pull request whose CI passed.
# The deploy does not test again, so this is what keeps untested code off the site.
# Usage: ci-passed.sh <owner/repo> <sha>; needs gh with read access to pull requests and checks.
set -euo pipefail

readonly REPO="${1:?usage: ci-passed.sh <owner/repo> <sha>}"
readonly SHA="${2:?usage: ci-passed.sh <owner/repo> <sha>}"
readonly CHECK='CI passed' # the last job of .github/workflows/ci.yml
readonly ATTEMPTS=5
readonly DELAY_SECONDS="${CI_PASSED_DELAY_SECONDS:-3}"

# GitHub can take a moment to tie a merge to its pull request.
head=''
for ((attempt = 1; attempt <= ATTEMPTS; attempt++)); do
  head="$(gh api "repos/$REPO/commits/$SHA/pulls" \
    --jq "[.[] | select(.merge_commit_sha == \"$SHA\") | .head.sha][0] // \"\"")"
  [ -n "$head" ] && break
  sleep "$DELAY_SECONDS"
done
if [ -z "$head" ]; then
  echo "ci-passed: ${SHA:0:7} is not the merge of a pull request; not deploying" >&2
  exit 1
fi

result="$(gh api "repos/$REPO/commits/$head/check-runs?check_name=${CHECK// /%20}" \
  --jq '[.check_runs[] | select(.app.slug == "github-actions") | .conclusion][0] // "missing"')"
if [ "$result" != success ]; then
  echo "ci-passed: '$CHECK' of ${head:0:7} is $result; not deploying ${SHA:0:7}" >&2
  exit 1
fi
echo "ci-passed: ${head:0:7} passed CI; ${SHA:0:7} may be deployed"
