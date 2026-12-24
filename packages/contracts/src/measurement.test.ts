import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import {
  adsIdSchema,
  adsLabelSchema,
  DEFAULT_MEASUREMENT_SETTINGS,
  ga4IdSchema,
  measurementSettingsSchema,
  naverVerificationSchema,
} from './measurement.js';

function keyOf(result: { error?: z.ZodError }): unknown {
  const issue = result.error?.issues[0];
  return issue && 'params' in issue ? (issue.params as { key?: string }).key : undefined;
}

describe('ga4IdSchema', () => {
  it('accepts a GA4 id', () => {
    expect(ga4IdSchema.parse('G-AB12CD34')).toBe('G-AB12CD34');
  });

  it('trims and turns an empty string into null', () => {
    expect(ga4IdSchema.parse(' G-AB12CD34 ')).toBe('G-AB12CD34');
    expect(ga4IdSchema.parse('   ')).toBeNull();
    expect(ga4IdSchema.parse(null)).toBeNull();
  });

  it('rejects lower case and short ids with its own key', () => {
    const result = ga4IdSchema.safeParse('g-ab12');
    expect(result.success).toBe(false);
    expect(keyOf(result)).toBe('ga4IdFormat');
    expect(ga4IdSchema.safeParse('G-ABC').success).toBe(false);
    expect(ga4IdSchema.safeParse('G-ABCDEFGHIJKLMNOPQ').success).toBe(false);
  });
});

describe('adsIdSchema', () => {
  it('accepts an Ads id', () => {
    expect(adsIdSchema.parse('AW-123456789')).toBe('AW-123456789');
  });

  it('rejects letters and short ids with its own key', () => {
    const result = adsIdSchema.safeParse('AW-12a');
    expect(result.success).toBe(false);
    expect(keyOf(result)).toBe('adsIdFormat');
    expect(adsIdSchema.safeParse('AW-12345').success).toBe(false);
  });

  it('turns an empty string into null', () => {
    expect(adsIdSchema.parse('')).toBeNull();
  });
});

describe('adsLabelSchema', () => {
  it('accepts a label', () => {
    expect(adsLabelSchema.parse('AbC-d_9xYz')).toBe('AbC-d_9xYz');
  });

  it('rejects a bad label with its own key', () => {
    const result = adsLabelSchema.safeParse('ab c');
    expect(result.success).toBe(false);
    expect(keyOf(result)).toBe('adsLabelFormat');
    expect(adsLabelSchema.safeParse('abc').success).toBe(false);
    expect(adsLabelSchema.safeParse('a'.repeat(41)).success).toBe(false);
  });

  it('turns an empty string into null', () => {
    expect(adsLabelSchema.parse('')).toBeNull();
  });
});

describe('naverVerificationSchema', () => {
  it('accepts a code of 10 to 80 characters', () => {
    expect(naverVerificationSchema.parse('a1b2c3d4e5')).toBe('a1b2c3d4e5');
  });

  it('rejects a bad code with its own key', () => {
    const result = naverVerificationSchema.safeParse('short');
    expect(result.success).toBe(false);
    expect(keyOf(result)).toBe('naverVerificationFormat');
    expect(naverVerificationSchema.safeParse('a'.repeat(81)).success).toBe(false);
    expect(naverVerificationSchema.safeParse('abcdefghij"').success).toBe(false);
  });

  it('turns an empty string into null', () => {
    expect(naverVerificationSchema.parse('')).toBeNull();
  });
});

describe('measurementSettingsSchema', () => {
  it('accepts the defaults, all null', () => {
    expect(measurementSettingsSchema.parse(DEFAULT_MEASUREMENT_SETTINGS)).toEqual({
      ga4Id: null,
      adsId: null,
      adsChatLabel: null,
      adsCallLabel: null,
      naverVerification: null,
    });
  });

  it('rejects unknown fields', () => {
    expect(
      measurementSettingsSchema.safeParse({ ...DEFAULT_MEASUREMENT_SETTINGS, x: 1 }).success,
    ).toBe(false);
  });
});
