import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  DEFAULT_THEME_SETTINGS,
  THEME_ATTRIBUTE_NAME,
  THEME_KEYS,
  activeThemeOn,
  datedThemeSchema,
  nextOccurrence,
  offsetsFromDates,
  recurringThemeSchema,
  themeAttributeValue,
  themeOccurrences,
  themeOverlaps,
  themeSettingsSchema,
  type ThemeSettings,
} from './themes.js';

const defaults = DEFAULT_THEME_SETTINGS;

describe('default settings', () => {
  it('are valid', () => {
    expect(themeSettingsSchema.safeParse(defaults).success).toBe(true);
  });
});

describe('activeThemeOn with the defaults', () => {
  it.each([
    ['2026-12-20', 'CHRISTMAS'],
    ['2027-01-01', 'CHRISTMAS'],
    ['2027-01-02', null],
    ['2027-01-30', 'TET'],
    ['2027-01-29', null],
    ['2027-02-12', 'TET'],
    ['2027-02-13', null],
    ['2026-09-18', 'MID_AUTUMN'],
    ['2026-09-25', 'MID_AUTUMN'],
    ['2026-09-26', null],
  ])('%s -> %s', (date, expected) => {
    expect(activeThemeOn(defaults, date)).toBe(expected);
  });
});

describe('fireworks', () => {
  const fireworks = (enabled: boolean, startsOn: string | null, endsOn: string | null) =>
    ({ ...defaults, FIREWORKS: { enabled, startsOn, endsOn } }) satisfies ThemeSettings;

  it('is active inside its dates when enabled', () => {
    const settings = fireworks(true, '2027-05-31', '2027-07-12');
    expect(activeThemeOn(settings, '2027-06-01')).toBe('FIREWORKS');
    expect(activeThemeOn(settings, '2027-07-13')).toBeNull();
  });

  it('is off when disabled', () => {
    expect(activeThemeOn(fireworks(false, '2027-05-31', '2027-07-12'), '2027-06-01')).toBeNull();
  });

  it('never shows without dates', () => {
    expect(activeThemeOn(fireworks(true, null, null), '2027-06-01')).toBeNull();
  });
});

describe('overlapping themes', () => {
  const overlapping: ThemeSettings = {
    ...defaults,
    CHRISTMAS: { enabled: true, startOffset: -5, endOffset: 45 },
  };

  it('lets the earlier theme win', () => {
    expect(activeThemeOn(overlapping, '2027-02-01')).toBe('TET');
    expect(activeThemeOn(overlapping, '2027-01-20')).toBe('CHRISTMAS');
  });

  it('reports the pair', () => {
    expect(themeOverlaps(overlapping, '2026-06-01')).toEqual([
      { first: 'TET', second: 'CHRISTMAS' },
    ]);
  });

  it('reports nothing for the defaults', () => {
    expect(themeOverlaps(defaults, '2026-06-01')).toEqual([]);
  });

  it('ignores a switched-off theme', () => {
    const off = { ...overlapping, CHRISTMAS: { ...overlapping.CHRISTMAS, enabled: false } };
    expect(themeOverlaps(off, '2026-06-01')).toEqual([]);
  });
});

describe('nextOccurrence', () => {
  it('returns the run in progress', () => {
    expect(nextOccurrence(defaults, 'TET', '2027-02-01')).toEqual({
      startsOn: '2027-01-30',
      endsOn: '2027-02-12',
    });
  });

  it('returns the next run after one has ended', () => {
    expect(nextOccurrence(defaults, 'TET', '2027-03-01')).toEqual({
      startsOn: '2028-01-19',
      endsOn: '2028-02-01',
    });
  });

  it('returns null for fireworks without dates', () => {
    expect(nextOccurrence(defaults, 'FIREWORKS', '2027-03-01')).toBeNull();
  });
});

describe('offsetsFromDates', () => {
  it('turns Tết dates into offsets', () => {
    expect(offsetsFromDates('TET', '2027-01-30', '2027-02-12')).toEqual({
      startOffset: -7,
      endOffset: 6,
    });
  });

  it('handles Christmas across the new year', () => {
    expect(offsetsFromDates('CHRISTMAS', '2026-12-20', '2027-01-01')).toEqual({
      startOffset: -5,
      endOffset: 7,
    });
  });

  it('picks the anchor of the right year when the run starts in the year before', () => {
    expect(offsetsFromDates('TET', '2026-12-30', '2027-02-06')).toEqual({
      startOffset: -38,
      endOffset: 0,
    });
  });
});

describe('schemas', () => {
  it('rejects a start after the end', () => {
    expect(
      recurringThemeSchema.safeParse({ enabled: true, startOffset: 3, endOffset: 2 }).success,
    ).toBe(false);
  });

  it('rejects an offset of 46', () => {
    expect(
      recurringThemeSchema.safeParse({ enabled: true, startOffset: 0, endOffset: 46 }).success,
    ).toBe(false);
    expect(
      recurringThemeSchema.safeParse({ enabled: true, startOffset: -46, endOffset: 0 }).success,
    ).toBe(false);
  });

  it('accepts offsets of exactly 45', () => {
    expect(
      recurringThemeSchema.safeParse({ enabled: true, startOffset: -45, endOffset: 45 }).success,
    ).toBe(true);
  });

  it('limits fireworks to 90 days', () => {
    const run = (endsOn: string) =>
      datedThemeSchema.safeParse({ enabled: true, startsOn: '2027-01-01', endsOn }).success;
    expect(run('2027-03-31')).toBe(true);
    expect(run('2027-04-01')).toBe(false);
  });

  it('rejects fireworks with only one date', () => {
    expect(
      datedThemeSchema.safeParse({ enabled: true, startsOn: '2027-01-01', endsOn: null }).success,
    ).toBe(false);
    expect(
      datedThemeSchema.safeParse({ enabled: true, startsOn: null, endsOn: '2027-01-01' }).success,
    ).toBe(false);
  });

  it('allows enabled fireworks without dates, and rejects a reversed range', () => {
    expect(
      datedThemeSchema.safeParse({ enabled: true, startsOn: null, endsOn: null }).success,
    ).toBe(true);
    expect(
      datedThemeSchema.safeParse({ enabled: true, startsOn: '2027-02-01', endsOn: '2027-01-01' })
        .success,
    ).toBe(false);
  });

  it('rejects unknown keys', () => {
    expect(themeSettingsSchema.safeParse({ ...defaults, EXTRA: 1 }).success).toBe(false);
  });
});

/** The `params.key` of every issue the schema raises for a value. */
function issueKeys(schema: z.ZodType, value: unknown): unknown[] {
  const result = schema.safeParse(value);
  return result.success
    ? []
    : result.error.issues.map((issue) => (issue as { params?: { key?: unknown } }).params?.key);
}

describe('schema issue keys', () => {
  it('names the reversed offsets and dates', () => {
    expect(
      issueKeys(recurringThemeSchema, { enabled: true, startOffset: 3, endOffset: 2 }),
    ).toEqual(['rangeBackwards']);
    expect(
      issueKeys(datedThemeSchema, { enabled: true, startsOn: '2027-02-01', endsOn: '2027-01-01' }),
    ).toEqual(['rangeBackwards']);
  });

  it('names a fireworks run that is too long', () => {
    expect(
      issueKeys(datedThemeSchema, { enabled: true, startsOn: '2027-01-01', endsOn: '2027-04-01' }),
    ).toEqual(['themeRangeTooLong']);
  });

  it('names a half-filled fireworks run', () => {
    expect(
      issueKeys(datedThemeSchema, { enabled: true, startsOn: '2027-01-01', endsOn: null }),
    ).toEqual(['themeDatesIncomplete']);
  });
});

describe('runs that start in the December before their anchor', () => {
  const early = (startOffset: number, endOffset: number): ThemeSettings => ({
    ...defaults,
    TET: { enabled: true, startOffset, endOffset },
  });

  // Tết 2028 is 2028-01-26, so -45 days is 2027-12-12; Tết 2029 is 2029-02-13, so -45 is 2028-12-30.
  it.each([
    ['2026-12-27', '2027-12-12'],
    ['2027-12-12', '2027-12-12'],
    ['2027-12-17', '2028-12-30'],
    ['2027-12-27', '2028-12-30'],
  ])('nextOccurrence of a one-day run after %s starts on %s', (date, startsOn) => {
    expect(nextOccurrence(early(-45, -45), 'TET', date)).toEqual({ startsOn, endsOn: startsOn });
  });

  it('nextOccurrence finds a December run of several days', () => {
    expect(nextOccurrence(early(-45, -40), 'TET', '2027-12-14')).toEqual({
      startsOn: '2027-12-12',
      endsOn: '2027-12-17',
    });
    expect(nextOccurrence(early(-45, -40), 'TET', '2027-12-22')).toEqual({
      startsOn: '2028-12-30',
      endsOn: '2029-01-04',
    });
  });

  it('themeOverlaps sees a Christmas run inside the window that overlaps such a run', () => {
    const settings: ThemeSettings = {
      ...early(-45, 6),
      CHRISTMAS: { enabled: true, startOffset: -12, endOffset: -10 },
    };
    expect(activeThemeOn(settings, '2027-12-14')).toBe('TET');
    expect(themeOverlaps(settings, '2026-12-26')).toEqual([{ first: 'TET', second: 'CHRISTMAS' }]);
  });
});

describe('themeOverlaps window', () => {
  const overlapping: ThemeSettings = {
    ...defaults,
    CHRISTMAS: { enabled: true, startOffset: -5, endOffset: 45 },
  };
  // Tết 2027 is 2027-02-06 and its run starts 2027-01-30, so the only shared days are 30 Jan to 8 Feb.

  it('includes an overlap on the last day of the window', () => {
    // 365 days from 2026-01-31 end on 2027-01-30, the first shared day.
    expect(themeOverlaps(overlapping, '2026-01-31')).toHaveLength(1);
  });

  it('leaves out an overlap that starts the day after the window', () => {
    // The window from 2025-01-30 ends on 2026-01-29; Tết 2026 starts 2026-02-10 with Christmas 2025 over.
    expect(themeOverlaps(overlapping, '2026-01-29')).toEqual([]);
  });

  it('includes an overlap that ended on the first day of the window', () => {
    // Christmas 2025 run ends 2026-02-08 (45 days after 25 Dec) and Tết 2026 run starts 2026-02-10.
    expect(themeOverlaps(overlapping, '2027-02-08')).toEqual([
      { first: 'TET', second: 'CHRISTMAS' },
    ]);
  });
});

describe('priority between other themes', () => {
  it('lets FIREWORKS win over MID_AUTUMN', () => {
    const settings: ThemeSettings = {
      ...defaults,
      FIREWORKS: { enabled: true, startsOn: '2026-09-20', endsOn: '2026-10-05' },
    };
    expect(activeThemeOn(settings, '2026-09-22')).toBe('FIREWORKS');
    expect(activeThemeOn(settings, '2026-09-19')).toBe('MID_AUTUMN');
    expect(themeOverlaps(settings, '2026-06-01')).toEqual([
      { first: 'FIREWORKS', second: 'MID_AUTUMN' },
    ]);
  });
});

describe('themeOccurrences', () => {
  it('ignores whether the theme is switched on', () => {
    const settings: ThemeSettings = { ...defaults, TET: { ...defaults.TET, enabled: false } };
    expect(themeOccurrences(settings, 'TET', '2027-03-01')).toHaveLength(3);
  });
});

describe('theme attribute', () => {
  it('is data-theme', () => {
    expect(THEME_ATTRIBUTE_NAME).toBe('data-theme');
  });

  it('has a lower case, hyphenated value for every theme', () => {
    expect(THEME_KEYS.map(themeAttributeValue)).toEqual([
      'tet',
      'fireworks',
      'mid-autumn',
      'christmas',
    ]);
  });
});
