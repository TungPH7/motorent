import { DURATION_PATTERN, durationToSeconds } from './duration';

describe('durationToSeconds', () => {
  it('reads seconds, minutes, hours and days', () => {
    expect(durationToSeconds('45s')).toBe(45);
    expect(durationToSeconds('15m')).toBe(900);
    expect(durationToSeconds('2h')).toBe(7200);
    expect(durationToSeconds('1d')).toBe(86_400);
  });

  it('throws on anything else', () => {
    for (const value of ['15', 'm', '1.5h', '1w', ' 15m']) {
      expect(DURATION_PATTERN.test(value)).toBe(false);
      expect(() => durationToSeconds(value)).toThrow(/duration/);
    }
  });
});
