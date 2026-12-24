import { describe, expect, it } from 'vitest';
import {
  CONSENT_BANNER_TIME_ZONES,
  EEA_UK_CH_REGIONS,
  needsConsentBanner,
} from './consent-regions.js';

describe('EEA_UK_CH_REGIONS', () => {
  it('has 32 distinct codes, with GB and CH', () => {
    expect(EEA_UK_CH_REGIONS).toHaveLength(32);
    expect(new Set(EEA_UK_CH_REGIONS).size).toBe(32);
    expect(EEA_UK_CH_REGIONS).toContain('GB');
    expect(EEA_UK_CH_REGIONS).toContain('CH');
  });
});

describe('needsConsentBanner', () => {
  it('is true for Europe/ time zones and the listed Atlantic and Arctic ones', () => {
    expect(needsConsentBanner('Europe/Berlin')).toBe(true);
    expect(needsConsentBanner('Atlantic/Reykjavik')).toBe(true);
    expect(needsConsentBanner('Asia/Nicosia')).toBe(true);
    expect(needsConsentBanner('Indian/Reunion')).toBe(true);
    for (const zone of CONSENT_BANNER_TIME_ZONES) expect(needsConsentBanner(zone)).toBe(true);
  });

  it('is false elsewhere', () => {
    expect(needsConsentBanner('Asia/Ho_Chi_Minh')).toBe(false);
    expect(needsConsentBanner('America/New_York')).toBe(false);
    expect(needsConsentBanner('Atlantic/Bermuda')).toBe(false);
  });
});
