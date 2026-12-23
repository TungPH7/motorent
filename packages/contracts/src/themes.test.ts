import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME_SETTINGS,
  activeThemeOn,
  datedThemeSchema,
  nextOccurrence,
  offsetsFromDates,
  recurringThemeSchema,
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
