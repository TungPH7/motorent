import type { CalendarEntry } from '@motorent/contracts/calendar';

const PERCENT = 100;

export interface CalendarWindow {
  /** ms since epoch */
  start: number;
  end: number;
}

/** A hold or a rental as a bar on its vehicle's lane, placed by its share of the window. */
export interface CalendarBar {
  /** One bar: the hold's id, or the contract's with the segment (a swap makes two bars). */
  entryId: string;
  /** The record the bar opens: the hold's or the contract's id, as `kind` says. */
  linkId: string;
  kind: CalendarEntry['kind'];
  /** A rental whose bike is back: drawn muted, up to its real return. */
  returned: boolean;
  /** A contract whose required photos are not all on the server yet. */
  missingPhotos: boolean;
  vehicleId: string;
  startPercent: number;
  endPercent: number;
  /** Cut at the window's edges: the hold goes on before or after it. */
  startsBefore: boolean;
  endsAfter: boolean;
  overdue: boolean;
  customerName: string;
  /** The hold's own times, uncut, for what the bar says aloud. */
  pickupAt: string;
  returnAt: string;
  /** Holds that overlap on one vehicle (a clash staff accepted) go on separate rows, from 0. */
  row: number;
}

const entryIdOf = (entry: CalendarEntry) =>
  entry.kind === 'HOLD' ? entry.holdId : `${entry.contractId}:${entry.segment.toString()}`;

const linkIdOf = (entry: CalendarEntry) =>
  entry.kind === 'HOLD' ? entry.holdId : entry.contractId;

/** Where an entry ends on the calendar: a late rental keeps its bike until now (§6.3.1). */
function busyUntil(entry: CalendarEntry, now: number): number {
  const returnAt = Date.parse(entry.returnAt);
  return entry.kind === 'CONTRACT' && entry.overdue ? Math.max(returnAt, now) : returnAt;
}

/** Rows per vehicle: each entry takes the first row free by its pick-up time. */
function rowsOf(entries: readonly CalendarEntry[], now: number): Map<string, number> {
  const rows = new Map<string, number>();
  const rowEnds = new Map<string, number[]>();
  const byPickup = [...entries].sort((a, b) => Date.parse(a.pickupAt) - Date.parse(b.pickupAt));
  for (const entry of byPickup) {
    const ends = rowEnds.get(entry.vehicleId) ?? [];
    const free = ends.findIndex((end) => end <= Date.parse(entry.pickupAt));
    const row = free === -1 ? ends.length : free;
    ends[row] = busyUntil(entry, now);
    rowEnds.set(entry.vehicleId, ends);
    rows.set(entryIdOf(entry), row);
  }
  return rows;
}

/** The bars of the holds and rentals seen in the window, in the order the api sent them. */
export function calendarBars(
  entries: readonly CalendarEntry[],
  window: CalendarWindow,
  now: number,
): CalendarBar[] {
  const span = window.end - window.start;
  const seen = entries.filter(
    (entry) => busyUntil(entry, now) > window.start && Date.parse(entry.pickupAt) < window.end,
  );
  const rows = rowsOf(seen, now);
  const percentOf = (at: number) =>
    ((Math.min(Math.max(at, window.start), window.end) - window.start) / span) * PERCENT;
  return seen.map((entry) => {
    const start = Date.parse(entry.pickupAt);
    const end = busyUntil(entry, now);
    return {
      entryId: entryIdOf(entry),
      linkId: linkIdOf(entry),
      kind: entry.kind,
      returned: entry.kind === 'CONTRACT' && entry.returned,
      missingPhotos: entry.kind === 'CONTRACT' && entry.missingPhotos,
      vehicleId: entry.vehicleId,
      startPercent: percentOf(start),
      endPercent: percentOf(end),
      startsBefore: start < window.start,
      endsAfter: end > window.end,
      overdue: entry.overdue,
      customerName: entry.customerName,
      pickupAt: entry.pickupAt,
      returnAt: entry.returnAt,
      row: rows.get(entryIdOf(entry)) ?? 0,
    };
  });
}
