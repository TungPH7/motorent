import { describe, expect, it } from 'vitest';
import { calendarQuerySchema } from './calendar.js';
import {
  createHoldRequestSchema,
  holdCheckRequestSchema,
  holdDurationMinutes,
  holdIsOverdue,
  intervalsOverlap,
} from './holds.js';
import { issuesOf } from './testing/issues.js';

const at = (iso: string) => Date.parse(iso);
const HOUR_MS = 3_600_000;

// 20/12 09:00 → 23/12 09:00 in Da Nang (UTC+7).
const hold = {
  vehicleId: 'cvehicle1',
  customerId: 'ccustomer1',
  pickupAt: '2026-12-20T02:00:00.000Z',
  returnAt: '2026-12-23T02:00:00.000Z',
  delivery: null,
  note: '',
  acknowledgeConflicts: false,
};

describe('schedule rules', () => {
  it('treats a return at 10:00 and a pick-up at 10:00 as back to back, not a clash', () => {
    const first = { start: at('2026-12-20T02:00:00Z'), end: at('2026-12-21T03:00:00Z') };
    expect(intervalsOverlap(first, { start: first.end, end: first.end + HOUR_MS })).toBe(false);
    expect(intervalsOverlap({ start: first.start - HOUR_MS, end: first.start }, first)).toBe(false);
    expect(intervalsOverlap(first, { start: first.end - 60_000, end: first.end + HOUR_MS })).toBe(
      true,
    );
    expect(
      intervalsOverlap(first, { start: first.start + HOUR_MS, end: first.end - HOUR_MS }),
    ).toBe(true);
  });

  it('marks a hold overdue once its pick-up has passed, and only while it is held', () => {
    const held = { status: 'HELD' as const, pickupAt: '2026-12-20T02:00:00Z' };
    expect(holdIsOverdue(held, new Date('2026-12-20T01:59:00Z'))).toBe(false);
    expect(holdIsOverdue(held, new Date('2026-12-20T02:01:00Z'))).toBe(true);
    expect(holdIsOverdue({ ...held, status: 'CANCELLED' }, new Date('2026-12-21T00:00:00Z'))).toBe(
      false,
    );
    expect(holdIsOverdue({ ...held, status: 'CONVERTED' }, new Date('2026-12-21T00:00:00Z'))).toBe(
      false,
    );
  });

  it('rounds a hold up to whole minutes for the price', () => {
    expect(holdDurationMinutes('2026-12-20T02:00:00Z', '2026-12-21T02:00:30Z')).toBe(24 * 60 + 1);
    expect(holdDurationMinutes('2026-12-20T02:00:00Z', '2026-12-23T02:00:00Z')).toBe(3 * 24 * 60);
  });
});

describe('hold request', () => {
  it('accepts a hold with a delivery', () => {
    const result = createHoldRequestSchema.safeParse({
      ...hold,
      delivery: {
        address: ' 12 Võ Nguyên Giáp, Đà Nẵng ',
        distanceMeters: 3_400,
        estimateId: null,
      },
    });
    expect(result.success).toBe(true);
    expect(result.data?.delivery?.address).toBe('12 Võ Nguyên Giáp, Đà Nẵng');
  });

  it('refuses a return before the pick-up and a hold longer than a year', () => {
    expect(
      issuesOf(createHoldRequestSchema.safeParse({ ...hold, returnAt: hold.pickupAt })),
    ).toEqual([{ path: 'returnAt', key: 'returnBeforePickup' }]);
    expect(
      issuesOf(
        createHoldRequestSchema.safeParse({ ...hold, returnAt: '2027-12-21T02:01:00.000Z' }),
      ),
    ).toEqual([{ path: 'returnAt', key: 'holdTooLong' }]);
    expect(
      createHoldRequestSchema.safeParse({ ...hold, returnAt: '2027-12-21T02:00:00.000Z' }).success,
    ).toBe(true);
  });

  it('checks the times of a schedule check the same way', () => {
    const check = { vehicleId: 'cvehicle1', pickupAt: hold.returnAt, returnAt: hold.pickupAt };
    expect(issuesOf(holdCheckRequestSchema.safeParse({ ...check, holdId: null }))).toEqual([
      { path: 'returnAt', key: 'returnBeforePickup' },
    ]);
  });

  it('refuses a delivery farther than a delivery can be', () => {
    expect(
      createHoldRequestSchema.safeParse({
        ...hold,
        delivery: { address: 'Hội An', distanceMeters: 500_001, estimateId: null },
      }).success,
    ).toBe(false);
  });
});

describe('calendar query', () => {
  it('needs an end after the start, within 62 days', () => {
    const from = '2026-12-19T17:00:00.000Z';
    expect(calendarQuerySchema.safeParse({ from, to: '2027-02-19T17:00:00.000Z' }).success).toBe(
      true,
    );
    expect(
      issuesOf(calendarQuerySchema.safeParse({ from, to: '2027-02-19T17:00:01.000Z' })),
    ).toEqual([{ path: 'to', key: 'calendarRangeTooLong' }]);
    expect(issuesOf(calendarQuerySchema.safeParse({ from, to: from }))).toEqual([
      { path: 'to', key: 'calendarRangeEmpty' },
    ]);
  });
});

describe('hold check request', () => {
  it('checks for no contract unless one is named: a contract never clashes with itself', () => {
    const parsed = holdCheckRequestSchema.parse({
      vehicleId: 'cvehicle1',
      pickupAt: '2026-12-20T02:00:00.000Z',
      returnAt: '2026-12-22T02:00:00.000Z',
      holdId: null,
    });
    expect(parsed.contractId).toBeNull();
  });
});
