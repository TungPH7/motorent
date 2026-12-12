import type { CalendarEntry } from '@motorent/contracts/calendar';
import { describe, expect, it } from 'vitest';
import { calendarBars } from './calendar-bars';

// 20/12 00:00 to 27/12 00:00 on the shop's clock (UTC+7).
const WINDOW = {
  start: Date.parse('2026-12-19T17:00:00.000Z'),
  end: Date.parse('2026-12-26T17:00:00.000Z'),
};

/** Before every entry's return: no rental is late. */
const NOW = WINDOW.start;

type HoldEntry = Extract<CalendarEntry, { kind: 'HOLD' }>;

function entry(overrides: Partial<HoldEntry> = {}): HoldEntry {
  return {
    kind: 'HOLD',
    holdId: 'hold-1',
    vehicleId: 'vehicle-1',
    customerName: 'Jane Smith',
    pickupAt: '2026-12-20T02:00:00.000Z',
    returnAt: '2026-12-23T02:00:00.000Z',
    overdue: false,
    ...overrides,
  };
}

describe('calendarBars', () => {
  it('places a hold by its share of the week', () => {
    const [bar] = calendarBars([entry()], WINDOW, NOW);
    expect(bar?.startPercent).toBeCloseTo(5.36, 2);
    expect(bar?.endPercent).toBeCloseTo(48.21, 2);
    expect(bar).toMatchObject({
      entryId: 'hold-1',
      kind: 'HOLD',
      missingPhotos: false,
      vehicleId: 'vehicle-1',
      customerName: 'Jane Smith',
      startsBefore: false,
      endsAfter: false,
      overdue: false,
      row: 0,
    });
  });

  it('cuts a hold that started before the week at its first day', () => {
    const [bar] = calendarBars([entry({ pickupAt: '2026-12-18T02:00:00.000Z' })], WINDOW, NOW);
    expect(bar).toMatchObject({ startPercent: 0, startsBefore: true });
  });

  it('cuts a hold that runs past the week at its last day', () => {
    const [bar] = calendarBars([entry({ returnAt: '2027-01-02T02:00:00.000Z' })], WINDOW, NOW);
    expect(bar).toMatchObject({ endPercent: 100, endsAfter: true });
  });

  it('puts holds that overlap on one bike (a clash staff accepted) on separate rows', () => {
    const bars = calendarBars(
      [
        entry(),
        entry({ holdId: 'hold-2', pickupAt: '2026-12-21T02:00:00.000Z' }),
        entry({
          holdId: 'hold-3',
          pickupAt: '2026-12-23T02:00:00.000Z',
          returnAt: '2026-12-24T02:00:00.000Z',
        }),
        entry({ holdId: 'hold-4', vehicleId: 'vehicle-2' }),
      ],
      WINDOW,
      NOW,
    );
    expect(bars.map((bar) => [bar.entryId, bar.row])).toEqual([
      ['hold-1', 0],
      ['hold-2', 1],
      ['hold-3', 0],
      ['hold-4', 0],
    ]);
  });

  it('draws a rental with the holds of its bike, and a late one up to now', () => {
    const late: CalendarEntry = {
      kind: 'CONTRACT',
      contractId: 'contract-1',
      vehicleId: 'vehicle-1',
      customerName: 'Ana Lima',
      pickupAt: '2026-12-17T02:00:00.000Z',
      returnAt: '2026-12-19T02:00:00.000Z',
      overdue: true,
      missingPhotos: true,
      returned: false,
      segment: 0,
    };
    const now = Date.parse('2026-12-21T02:00:00.000Z');
    const bars = calendarBars([late, entry()], WINDOW, now);
    expect(bars.map((bar) => [bar.entryId, bar.kind, bar.row])).toEqual([
      ['contract-1:0', 'CONTRACT', 0],
      ['hold-1', 'HOLD', 1],
    ]);
    expect(bars[0]).toMatchObject({ missingPhotos: true, startPercent: 0, startsBefore: true });
    // Up to 21/12 09:00 on the shop clock: a day and 9 hours into the week.
    expect(bars[0]?.endPercent).toBeCloseTo(((24 + 9) / (7 * 24)) * 100, 2);
  });
});
