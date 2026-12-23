/** The shop's clock: Da Nang. A shop day runs from 00:00 to 24:00 there (spec §6.3.2, revenue). */
export const SHOP_TIME_ZONE = 'Asia/Ho_Chi_Minh';

/** How revenue is grouped: the days of a month, the months of a year, or every year. */
export const REVENUE_GRANULARITIES = ['DAY', 'MONTH', 'YEAR'] as const;
export type RevenueGranularity = (typeof REVENUE_GRANULARITIES)[number];

const MS_PER_DAY = 86_400_000;
const MONTHS_PER_YEAR = 12;

const partsFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: SHOP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function wallClock(at: Date): WallClock {
  const value = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(partsFormat.formatToParts(at).find((part) => part.type === type)?.value ?? '0');
  return {
    year: value('year'),
    month: value('month'),
    day: value('day'),
    hour: value('hour'),
    minute: value('minute'),
    second: value('second'),
  };
}

const pad = (value: number, length = 2): string => value.toString().padStart(length, '0');

/** How far the shop's clock is ahead of UTC at an instant, in milliseconds. */
function offsetAt(at: Date): number {
  const wall = wallClock(at);
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

function parseDate(date: string): { year: number; month: number; day: number } {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return { year, month, day };
}

/** The shop's calendar date (`YYYY-MM-DD`) at an instant. */
export function shopDateOf(at: Date): string {
  const wall = wallClock(at);
  return `${pad(wall.year, 4)}-${pad(wall.month)}-${pad(wall.day)}`;
}

/** The instant a shop day starts: 00:00 in Da Nang on that date. */
export function shopDayStart(date: string): Date {
  const { year, month, day } = parseDate(date);
  const midnightAsUtc = Date.UTC(year, month - 1, day);
  const guess = new Date(midnightAsUtc - offsetAt(new Date(midnightAsUtc)));
  return new Date(midnightAsUtc - offsetAt(guess));
}

/** A calendar date some days later (or earlier, with a negative count). */
export function addCalendarDays(date: string, days: number): string {
  const { year, month, day } = parseDate(date);
  return new Date(Date.UTC(year, month - 1, day) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Whole days from one calendar date to another (negative if it is earlier); no clock or zone involved. */
export function daysBetween(from: string, to: string): number {
  const a = parseDate(from);
  const b = parseDate(to);
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / MS_PER_DAY,
  );
}

/** The group an instant falls in: its shop day, month or year. */
export function bucketOf(granularity: RevenueGranularity, at: Date): string {
  const date = shopDateOf(at);
  if (granularity === 'DAY') return date;
  return granularity === 'MONTH' ? date.slice(0, 7) : date.slice(0, 4);
}

/** The shop days of a month (`YYYY-MM`) or a year (`YYYY`): first included, last excluded. */
export function periodRange(
  granularity: 'DAY' | 'MONTH',
  period: string,
): { from: string; to: string } {
  if (granularity === 'MONTH') {
    const year = Number(period);
    return { from: `${pad(year, 4)}-01-01`, to: `${pad(year + 1, 4)}-01-01` };
  }
  const { year, month } = parseDate(`${period}-01`);
  const next =
    month === MONTHS_PER_YEAR ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  return { from: `${period}-01`, to: `${pad(next.year, 4)}-${pad(next.month)}-01` };
}

/** Every group of a period: the days of a month, or the twelve months of a year. */
export function periodBuckets(granularity: 'DAY' | 'MONTH', period: string): string[] {
  if (granularity === 'MONTH') {
    return Array.from({ length: MONTHS_PER_YEAR }, (_, index) => `${period}-${pad(index + 1)}`);
  }
  const { from, to } = periodRange('DAY', period);
  const days: string[] = [];
  for (let date = from; date < to; date = addCalendarDays(date, 1)) days.push(date);
  return days;
}
