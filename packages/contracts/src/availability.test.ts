import { describe, expect, it } from 'vitest';
import { modelAvailability, type AvailabilityInput, type BusyInterval } from './availability.js';

// 10:00 in Da Nang on 2026-12-14.
const now = new Date('2026-12-14T03:00:00Z');
const at = (iso: string) => new Date(iso);
const hours = (count: number) => new Date(now.getTime() + count * 3_600_000);

/** A time the bike is taken while no guest has it: a hold, or a part of a rental that is over. */
const held = (from: Date, until: Date): BusyInterval => ({ from, until, withGuest: false });
/** A rental whose guest has the bike now and agreed to bring it back at `until`. */
const out = (until: Date): BusyInterval => ({ from: hours(-48), until, withGuest: true });

const bike = (...busy: BusyInterval[]): AvailabilityInput['vehicles'][number] => ({
  technicalStatus: 'AVAILABLE',
  busy,
});
const inShop: AvailabilityInput['vehicles'][number] = {
  technicalStatus: 'IN_MAINTENANCE',
  busy: [],
};
const statusOf = (...vehicles: AvailabilityInput['vehicles']) =>
  modelAvailability({ vehicles, now });

const FREE = { status: 'AVAILABLE_TODAY', availableFrom: null };
const MAINTENANCE = { status: 'MAINTENANCE', availableFrom: null };
const backOn = (availableFrom: string | null) => ({ status: 'BACK_ON', availableFrom });

describe('modelAvailability', () => {
  it('is free today with nothing on the calendar', () => {
    expect(statusOf(bike())).toEqual(FREE);
  });

  it('is back today, not free today, while a guest has the bike until 23:30 tonight', () => {
    expect(statusOf(bike(out(at('2026-12-14T16:30:00Z'))))).toEqual(backOn('2026-12-14'));
  });

  it('is not free today when the guest took the bike before the pickup time', () => {
    const early = (from: Date, until: Date): BusyInterval => ({ from, until, withGuest: true });
    expect(statusOf(bike(early(hours(0.5), hours(5))))).toEqual(backOn('2026-12-14'));
    expect(statusOf(bike(early(hours(30), hours(54))))).toEqual(backOn('2026-12-16'));
  });

  it('is free today when a hold no guest came for ends at 23:30 tonight', () => {
    expect(statusOf(bike(held(hours(-24), at('2026-12-14T16:30:00Z'))))).toEqual(FREE);
  });

  it('is back tomorrow when a bike comes back at midnight', () => {
    const midnight = at('2026-12-14T17:00:00Z');
    expect(statusOf(bike(out(midnight)))).toEqual(backOn('2026-12-15'));
    expect(statusOf(bike(held(hours(-24), midnight)))).toEqual(backOn('2026-12-15'));
  });

  it.each([
    ['now', now],
    ['a few minutes ago', new Date(now.getTime() - 5 * 60_000)],
    ['yesterday', hours(-24)],
  ])('has no date while a guest keeps a bike due back %s', (_, until) => {
    expect(statusOf(bike(out(until)))).toEqual(backOn(null));
    // Held for someone else next: nobody knows any better when it is free.
    expect(statusOf(bike(out(until), held(hours(3), hours(50))))).toEqual(backOn(null));
  });

  it('is free today when the guest handed the bike back in the middle of the rental', () => {
    expect(statusOf(bike(held(hours(-48), hours(-2))))).toEqual(FREE);
  });

  it('counts a bike due back today as free only after a hold within a rental day of it', () => {
    const until = at('2026-12-18T05:00:00Z');
    expect(statusOf(bike(out(hours(6)), held(hours(24), until)))).toEqual(backOn('2026-12-18'));
    // A whole rental day lies between the two.
    expect(statusOf(bike(out(hours(6)), held(hours(30), until)))).toEqual(backOn('2026-12-14'));
  });

  it('is free today with one free bike, whatever the others do', () => {
    expect(statusOf(inShop, bike(out(hours(-1))), bike(out(hours(6))), bike())).toEqual(FREE);
  });

  it('is in maintenance when every bike is', () => {
    expect(statusOf(inShop, inShop)).toEqual(MAINTENANCE);
  });

  it('gives the earliest date any bike is back', () => {
    expect(
      statusOf(
        bike(out(at('2026-12-19T05:00:00Z'))),
        bike(out(at('2026-12-18T05:00:00Z'))),
        // A bike in maintenance is never counted, however free its calendar.
        inShop,
      ),
    ).toEqual(backOn('2026-12-18'));
  });

  it('gives the earliest known date when another bike is overdue', () => {
    expect(
      statusOf(bike(out(hours(-1))), bike(out(hours(80))), bike(held(hours(-1), hours(30)))),
    ).toEqual(backOn('2026-12-15'));
  });

  it('has no date when every bike that is not in maintenance is overdue', () => {
    expect(statusOf(inShop, bike(out(hours(-1))))).toEqual(backOn(null));
  });

  it('follows holds that run back to back, and stops at a gap', () => {
    const chained = [held(hours(-1), hours(2)), held(hours(2), at('2026-12-15T05:00:00Z'))];
    expect(statusOf(bike(...chained))).toEqual(backOn('2026-12-15'));
    // Free from an hour from now for a whole rental day, then taken again.
    const gap = [held(hours(26), at('2026-12-18T05:00:00Z')), held(hours(-1), hours(1))];
    expect(statusOf(bike(...gap))).toEqual(FREE);
  });

  it('does not call a bike free today when it is taken again within a rental day', () => {
    const busy = [
      held(hours(-1), hours(1)),
      // Held from tonight: three free hours are no rental.
      held(hours(4), at('2026-12-16T05:00:00Z')),
    ];
    expect(statusOf(bike(...busy))).toEqual(backOn('2026-12-16'));
  });
});
