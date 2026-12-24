import { Logger } from '@nestjs/common';
import { DEFAULT_THEME_SETTINGS, type ThemeSettings } from '@motorent/contracts/themes';
import { toThemes } from './settings.service';

const STORED: ThemeSettings = {
  TET: { enabled: false, startOffset: -3, endOffset: 4 },
  FIREWORKS: { enabled: true, startsOn: '2027-06-01', endsOn: '2027-07-15' },
  MID_AUTUMN: { enabled: false, startOffset: -2, endOffset: 1 },
  CHRISTMAS: { enabled: false, startOffset: -5, endOffset: 7 },
};

describe('toThemes', () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    warn.mockRestore();
  });

  it('reads a null or non-object value as the defaults', () => {
    expect(toThemes(null)).toEqual(DEFAULT_THEME_SETTINGS);
    expect(toThemes([1])).toEqual(DEFAULT_THEME_SETTINGS);
  });

  it('returns a healthy value unchanged', () => {
    expect(toThemes(STORED)).toEqual(STORED);
  });

  it('defaults only a damaged key: the other three keep what the owner saved', () => {
    const damaged = { ...STORED, MID_AUTUMN: { enabled: 'yes', startOffset: -2 } };
    expect(toThemes(damaged)).toEqual({
      ...STORED,
      MID_AUTUMN: DEFAULT_THEME_SETTINGS.MID_AUTUMN,
    });
  });

  it('defaults a missing key and keeps the rest', () => {
    const rest: Partial<ThemeSettings> = { ...STORED };
    delete rest.CHRISTMAS;
    expect(toThemes(rest)).toEqual({ ...STORED, CHRISTMAS: DEFAULT_THEME_SETTINGS.CHRISTMAS });
  });

  it('logs each bad key once, not on every read', () => {
    const damaged = { ...STORED, TET: { enabled: true, startOffset: 999, endOffset: 4 } };
    toThemes(damaged);
    const first = warn.mock.calls.length;
    expect(first).toBeGreaterThan(0);
    toThemes(damaged);
    expect(warn.mock.calls.length).toBe(first);
  });
});
