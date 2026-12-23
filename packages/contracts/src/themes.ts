import { z } from 'zod';
import { calendarDateSchema } from './dates.js';
import { midAutumn, vietnameseNewYear, type IsoDate } from './lunar.js';
import { addCalendarDays } from './shop-time.js';

/** The holiday themes, in priority order: when two overlap on a day, the earlier one wins. */
export const THEME_KEYS = ['TET', 'FIREWORKS', 'MID_AUTUMN', 'CHRISTMAS'] as const;
export type ThemeKey = (typeof THEME_KEYS)[number];

/** Themes that repeat every year, stored as day offsets from an anchor day. */
export type RecurringThemeKey = Exclude<ThemeKey, 'FIREWORKS'>;

/** How far, in days, a recurring theme may start before or end after its anchor. */
export const THEME_OFFSET_MIN = -45;
export const THEME_OFFSET_MAX = 45;
/** The longest fireworks period, counting both end days. */
export const FIREWORKS_MAX_DAYS = 90;

const OVERLAP_WINDOW_DAYS = 365;
const MS_PER_DAY = 86_400_000;
const CHRISTMAS_MONTH_DAY = '12-25';

const offsetSchema = z.number().int().min(THEME_OFFSET_MIN).max(THEME_OFFSET_MAX);

export const recurringThemeSchema = z
  .strictObject({
    enabled: z.boolean(),
    startOffset: offsetSchema,
    endOffset: offsetSchema,
  })
  .refine((value) => value.startOffset <= value.endOffset, { path: ['endOffset'] });
export type RecurringTheme = z.infer<typeof recurringThemeSchema>;

/** Whole days from one calendar date to another (UTC, so no clock or zone involved). */
function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY);
}

export const datedThemeSchema = z
  .strictObject({
    enabled: z.boolean(),
    startsOn: calendarDateSchema.nullable(),
    endsOn: calendarDateSchema.nullable(),
  })
  .superRefine((value, ctx) => {
    const { startsOn, endsOn } = value;
    if (startsOn === null && endsOn === null) return;
    if (startsOn === null || endsOn === null) {
      ctx.addIssue({ code: 'custom', path: [startsOn === null ? 'startsOn' : 'endsOn'] });
      return;
    }
    if (startsOn > endsOn) {
      ctx.addIssue({ code: 'custom', path: ['endsOn'] });
    } else if (daysBetween(startsOn, endsOn) + 1 > FIREWORKS_MAX_DAYS) {
      ctx.addIssue({ code: 'custom', path: ['endsOn'] });
    }
  });
export type DatedTheme = z.infer<typeof datedThemeSchema>;

export const themeSettingsSchema = z.strictObject({
  TET: recurringThemeSchema,
  FIREWORKS: datedThemeSchema,
  MID_AUTUMN: recurringThemeSchema,
  CHRISTMAS: recurringThemeSchema,
});
export type ThemeSettings = z.infer<typeof themeSettingsSchema>;

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  TET: { enabled: true, startOffset: -7, endOffset: 6 },
  FIREWORKS: { enabled: false, startsOn: null, endsOn: null },
  MID_AUTUMN: { enabled: true, startOffset: -7, endOffset: 0 },
  CHRISTMAS: { enabled: true, startOffset: -5, endOffset: 7 },
};

export interface ThemeRange {
  startsOn: IsoDate;
  endsOn: IsoDate;
}

/** The day a recurring theme's offsets count from: Tết's 1st, the Mid-Autumn full moon, or 25 Dec. */
export function themeAnchor(key: RecurringThemeKey, year: number): IsoDate {
  if (key === 'TET') return vietnameseNewYear(year);
  if (key === 'MID_AUTUMN') return midAutumn(year);
  return `${year.toString().padStart(4, '0')}-${CHRISTMAS_MONTH_DAY}`;
}

const yearOf = (date: IsoDate): number => Number(date.slice(0, 4));

/**
 * The runs of a theme in the year before, the year of and the year after `around`. Whether the theme
 * is switched on is ignored here on purpose: the admin shows the dates of a switched-off theme too.
 */
export function themeOccurrences(
  settings: ThemeSettings,
  key: ThemeKey,
  around: IsoDate,
): ThemeRange[] {
  if (key === 'FIREWORKS') {
    const { startsOn, endsOn } = settings.FIREWORKS;
    return startsOn !== null && endsOn !== null ? [{ startsOn, endsOn }] : [];
  }
  const { startOffset, endOffset } = settings[key];
  const year = yearOf(around);
  return [year - 1, year, year + 1].map((anchorYear) => {
    const anchor = themeAnchor(key, anchorYear);
    return {
      startsOn: addCalendarDays(anchor, startOffset),
      endsOn: addCalendarDays(anchor, endOffset),
    };
  });
}

function isActiveOn(settings: ThemeSettings, key: ThemeKey, date: IsoDate): boolean {
  return (
    settings[key].enabled &&
    themeOccurrences(settings, key, date).some((run) => run.startsOn <= date && date <= run.endsOn)
  );
}

/** The theme to show on a day: the first switched-on one, in priority order, whose run holds it. */
export function activeThemeOn(settings: ThemeSettings, date: IsoDate): ThemeKey | null {
  return THEME_KEYS.find((key) => isActiveOn(settings, key, date)) ?? null;
}

/**
 * The run that holds the date, or else the next one to start; `null` if there is none. Like
 * `themeOccurrences`, it ignores whether the theme is switched on.
 */
export function nextOccurrence(
  settings: ThemeSettings,
  key: ThemeKey,
  date: IsoDate,
): ThemeRange | null {
  const upcoming = themeOccurrences(settings, key, date)
    .filter((run) => run.endsOn >= date)
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  return upcoming[0] ?? null;
}

/**
 * The offsets of a typed-in run, relative to the anchor of the year whose anchor is nearest to the
 * middle of the run (so Christmas from 20 Dec to 1 Jan counts from 25 Dec of the first year).
 */
export function offsetsFromDates(
  key: RecurringThemeKey,
  startsOn: IsoDate,
  endsOn: IsoDate,
): { startOffset: number; endOffset: number } {
  const middle = addCalendarDays(startsOn, Math.floor(daysBetween(startsOn, endsOn) / 2));
  const year = yearOf(startsOn);
  const anchor = [year - 1, year, year + 1]
    .map((anchorYear) => themeAnchor(key, anchorYear))
    .reduce((best, candidate) =>
      Math.abs(daysBetween(candidate, middle)) < Math.abs(daysBetween(best, middle))
        ? candidate
        : best,
    );
  return { startOffset: daysBetween(anchor, startsOn), endOffset: daysBetween(anchor, endsOn) };
}

/** Pairs of switched-on themes that share at least one day within a year from `from`. */
export function themeOverlaps(
  settings: ThemeSettings,
  from: IsoDate,
): { first: ThemeKey; second: ThemeKey }[] {
  const overlaps: { first: ThemeKey; second: ThemeKey }[] = [];
  const runs = THEME_KEYS.map((key) => ({
    key,
    runs: settings[key].enabled ? themeOccurrences(settings, key, from) : [],
  }));
  const until = addCalendarDays(from, OVERLAP_WINDOW_DAYS - 1);
  runs.forEach((a, index) => {
    runs.slice(index + 1).forEach((b) => {
      const meet = a.runs.some((one) =>
        b.runs.some((other) => {
          const start = one.startsOn > other.startsOn ? one.startsOn : other.startsOn;
          const end = one.endsOn < other.endsOn ? one.endsOn : other.endsOn;
          return start <= end && start <= until && end >= from;
        }),
      );
      if (meet) overlaps.push({ first: a.key, second: b.key });
    });
  });
  return overlaps;
}
