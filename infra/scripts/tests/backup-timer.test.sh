#!/usr/bin/env bash
# Checks the nightly backup timer: it fires at 03:00 Da Nang time (20:00 UTC) whatever zone the VPS
# clock is set to, and runs backup-db.sh as the motorent user. Run: bash infra/scripts/tests/backup-timer.test.sh
set -euo pipefail

UNITS="$(cd "$(dirname "$0")/../../systemd" 2>/dev/null && pwd || true)"
readonly TIMER="$UNITS/motorent-backup.timer"
readonly SERVICE="$UNITS/motorent-backup.service"
failures=0

fail() {
  echo "FAIL: $1"
  failures=$((failures + 1))
}

if ! command -v systemd-analyze >/dev/null 2>&1; then
  echo "FAIL: systemd-analyze is needed to read the timer (run on Linux with systemd)"
  exit 1
fi
if [[ ! -f "$TIMER" || ! -f "$SERVICE" ]]; then
  echo "FAIL: infra/systemd/motorent-backup.timer and .service must exist"
  exit 1
fi

calendar="$(sed -n 's/^OnCalendar=//p' "$TIMER")"
[[ -n "$calendar" ]] || fail "the timer has no OnCalendar"
next="$(TZ=UTC systemd-analyze calendar --iterations=1 "$calendar" 2>&1 || true)"
grep -qE '(Next elapse|\(in UTC\)): .* 20:00:00 UTC' <<<"$next" || fail "OnCalendar '$calendar' is not 20:00 UTC: $next"
grep -qx 'Persistent=true' "$TIMER" || fail "a backup missed while the VPS was off must run at boot"
grep -qx 'Unit=motorent-backup.service' "$TIMER" || fail "the timer must start motorent-backup.service"

grep -qx 'User=motorent' "$SERVICE" || fail "the backup must run as the motorent user"
grep -qx 'ExecStart=/opt/motorent/current/infra/scripts/backup-db.sh nightly' "$SERVICE" ||
  fail "the service must run backup-db.sh nightly from the current release"

if ((failures > 0)); then
  echo "$failures check(s) failed"
  exit 1
fi
echo "backup timer: ok ($calendar)"
