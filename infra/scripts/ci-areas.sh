#!/usr/bin/env bash
# Reads changed paths on stdin, one a line, and prints which parts of the repo CI has to check:
# web=, admin=, api=, packages= (true or false), and e2e= (the apps whose browser tests run, as a JSON
# list), in the form GitHub reads as outputs.
set -euo pipefail

web=false admin=false api=false packages=false
all() { web=true admin=true api=true packages=true; }

while IFS= read -r path; do
  case "$path" in
    '' | docs/* | *.md) ;;
    apps/web/*) web=true ;;
    apps/admin/*) admin=true ;;
    # A1 and A2 both run on the api.
    apps/api/*) web=true admin=true api=true ;;
    # Shared packages, infra, the workflows, the lock file, and anything this list does not know.
    *) all ;;
  esac
done

e2e=''
[ "$web" = true ] && e2e='"web"'
[ "$admin" = true ] && e2e="${e2e:+$e2e,}\"admin\""

printf 'web=%s\nadmin=%s\napi=%s\npackages=%s\ne2e=[%s]\n' "$web" "$admin" "$api" "$packages" "$e2e"
