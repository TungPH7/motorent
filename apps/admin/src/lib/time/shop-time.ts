import { WEEKDAYS, type Weekday } from '@motorent/contracts/settings';
import { TIME_ZONE } from '~/config/app-config';

/**
 * Wall-clock time of the shop (Da Nang), whatever zone the phone or laptop is set to. Every time
 * typed into or read from a date-time input goes through here; the api only sees UTC.
 */

const MS_PER_MINUTE = 60_000;
const SHOP_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

const shopClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function wallClockOf(at: Date): WallClock {
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(shopClock.formatToParts(at).find((item) => item.type === type)?.value);
  return {
    year: part('year'),
    month: part('month'),
    day: part('day'),
    hour: part('hour'),
    minute: part('minute'),
  };
}

const pad = (value: number, width = 2) => String(value).padStart(width, '0');

function formatWallClock(clock: WallClock): string {
  return `${pad(clock.year, 4)}-${pad(clock.month)}-${pad(clock.day)}T${pad(clock.hour)}:${pad(clock.minute)}`;
}

/** The wall clock read as if it were UTC, in ms: what the zone's offset is measured against. */
const asUtc = (clock: WallClock) =>
  Date.UTC(clock.year, clock.month - 1, clock.day, clock.hour, clock.minute);

/** How far the shop's clock is ahead of UTC at `at`, in ms. */
function offsetAt(at: number): number {
  const whole = Math.floor(at / MS_PER_MINUTE) * MS_PER_MINUTE;
  return asUtc(wallClockOf(new Date(whole))) - whole;
}

/** `YYYY-MM-DDTHH:mm` on the shop's clock, as a `datetime-local` input shows it. */
export function toShopInput(iso: string): string {
  return formatWallClock(wallClockOf(new Date(iso)));
}

/** The moment (ISO, UTC) a `YYYY-MM-DDTHH:mm` on the shop's clock names; null if empty or invalid. */
export function fromShopInput(value: string): string | null {
  const match = SHOP_INPUT_PATTERN.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match.map(Number);
  const clock = { year, month, day, hour, minute } as WallClock;
  const guess = asUtc(clock);
  let moment = guess - offsetAt(guess);
  // Near a zone change the offset at the guess can differ from the offset at the moment itself.
  moment = guess - offsetAt(moment);
  const iso = new Date(moment).toISOString();
  return toShopInput(iso) === value ? iso : null;
}

/** The shop's calendar day of a moment, `YYYY-MM-DD`. */
export function shopDate(at: Date): string {
  return toShopInput(at.toISOString()).slice(0, 10);
}

/** Midnight of the shop's day that contains `at`. */
export function shopDayStart(at: Date): Date {
  return new Date(fromShopInput(`${shopDate(at)}T00:00`) ?? at.toISOString());
}

/** The same wall-clock time `days` shop days later (or earlier, when negative). */
export function addShopDays(at: Date, days: number): Date {
  const clock = wallClockOf(at);
  const shifted = new Date(asUtc({ ...clock, day: clock.day + days }));
  const target = formatWallClock({
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  });
  return new Date(fromShopInput(target) ?? at.toISOString());
}

/** The weekday of a shop date `YYYY-MM-DD` (MON…SUN, as opening hours are kept). */
export function shopWeekday(date: string): Weekday {
  const sundayFirst = new Date(`${date}T00:00:00.000Z`).getUTCDay();
  return WEEKDAYS[(sundayFirst + WEEKDAYS.length - 1) % WEEKDAYS.length] ?? 'MON';
}
