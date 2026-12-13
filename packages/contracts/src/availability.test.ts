import { describe, expect, it } from 'vitest';
import { modelAvailability } from './availability.js';

// 10:00 in Da Nang on 2026-12-14.
const now = new Date('2026-12-14T03:00:00Z');
const at = (iso: string) => new Date(iso);
const hours = (count: number) => new Date(now.getTime() + count * 3_600_000);

describe('modelAvailability', () => {
  it('is free today with nothing on the calendar', () => {
    expect(
      modelAvailability({ vehicles: [{ technicalStatus: 'AVAILABLE', busy: [] }], now }),
    ).toEqual({ status: 'AVAILABLE_TODAY', availableFrom: null });
  });

  it('is free today when a bike comes back at 23:30 tonight', () => {
    const busy = [{ from: hours(-24), until: at('2026-12-14T16:30:00Z') }];
    expect(
      modelAvailability({ vehicles: [{ technicalStatus: 'AVAILABLE', busy }], now }).status,
    ).toBe('AVAILABLE_TODAY');
  });

  it('is back tomorrow when a bike comes back at midnight', () => {
    const busy = [{ from: hours(-24), until: at('2026-12-14T17:00:00Z') }];
    expect(modelAvailability({ vehicles: [{ technicalStatus: 'AVAILABLE', busy }], now })).toEqual({
      status: 'BACK_ON',
      availableFrom: '2026-12-15',
    });
  });

  it('is free today when a late rental keeps the bike only until now', () => {
    const busy = [{ from: hours(-48), until: now }];
    expect(
      modelAvailability({ vehicles: [{ technicalStatus: 'AVAILABLE', busy }], now }).status,
    ).toBe('AVAILABLE_TODAY');
  });

  it('is free today with one bike in maintenance and one free', () => {
    expect(
      modelAvailability({
        vehicles: [
          { technicalStatus: 'IN_MAINTENANCE', busy: [] },
          { technicalStatus: 'AVAILABLE', busy: [] },
        ],
        now,
      }).status,
    ).toBe('AVAILABLE_TODAY');
  });

  it('is in maintenance when every bike is', () => {
    expect(
      modelAvailability({ vehicles: [{ technicalStatus: 'IN_MAINTENANCE', busy: [] }], now }),
    ).toEqual({ status: 'MAINTENANCE', availableFrom: null });
  });

  it('gives the earliest date any bike is back', () => {
    const vehicles = [
      {
        technicalStatus: 'AVAILABLE' as const,
        busy: [{ from: hours(-1), until: at('2026-12-19T05:00:00Z') }],
      },
      {
        technicalStatus: 'AVAILABLE' as const,
        busy: [{ from: hours(-1), until: at('2026-12-18T05:00:00Z') }],
      },
      // A bike in maintenance is never counted, however free its calendar.
      { technicalStatus: 'IN_MAINTENANCE' as const, busy: [] },
    ];
    expect(modelAvailability({ vehicles, now })).toEqual({
      status: 'BACK_ON',
      availableFrom: '2026-12-18',
    });
  });

  it('follows bookings that run back to back, and stops at a gap', () => {
    const chained = [
      { from: hours(-1), until: hours(2) },
      { from: hours(2), until: at('2026-12-15T05:00:00Z') },
    ];
    expect(
      modelAvailability({ vehicles: [{ technicalStatus: 'AVAILABLE', busy: chained }], now }),
    ).toEqual({ status: 'BACK_ON', availableFrom: '2026-12-15' });
    // Free from an hour from now for a whole rental day, then taken again.
    const gap = [
      { from: hours(26), until: at('2026-12-18T05:00:00Z') },
      { from: hours(-1), until: hours(1) },
    ];
    expect(
      modelAvailability({ vehicles: [{ technicalStatus: 'AVAILABLE', busy: gap }], now }).status,
    ).toBe('AVAILABLE_TODAY');
  });

  it('does not call a bike free today when it is taken again within a rental day', () => {
    const busy = [
      { from: hours(-1), until: hours(1) },
      // Held from tonight: three free hours are no rental.
      { from: hours(4), until: at('2026-12-16T05:00:00Z') },
    ];
    expect(modelAvailability({ vehicles: [{ technicalStatus: 'AVAILABLE', busy }], now })).toEqual({
      status: 'BACK_ON',
      availableFrom: '2026-12-16',
    });
  });
});
