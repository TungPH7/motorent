import { describe, expect, it } from 'vitest';
import { SLUG_MAX, slugSchema, slugify } from './slug.js';

describe('slugify', () => {
  it('turns a model name into a slug', () => {
    expect(slugify('Honda Lead 125')).toBe('honda-lead-125');
    expect(slugify('VinFast Evo Lite Neo')).toBe('vinfast-evo-lite-neo');
  });

  it('drops Vietnamese marks, đ included', () => {
    expect(slugify('Xe điện Đà Nẵng')).toBe('xe-dien-da-nang');
  });

  it('trims marks and dashes at both ends', () => {
    expect(slugify('  --A  ')).toBe('a');
  });

  it('cuts a long name without leaving a dash at the end', () => {
    const slug = slugify(`${'a'.repeat(59)} bike`);
    expect(slug.length).toBeLessThanOrEqual(SLUG_MAX);
    expect(slug.endsWith('-')).toBe(false);
    expect(slugSchema.safeParse(slug).success).toBe(true);
  });
});

describe('slugify with a longer limit', () => {
  it('cuts at the given length, not at the model limit', () => {
    const slug = slugify(`${'a'.repeat(70)} bike`, 80);
    expect(slug.length).toBeGreaterThan(SLUG_MAX);
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith('-')).toBe(false);
  });

  it('keeps the model limit when no length is given', () => {
    expect(slugify('a'.repeat(100)).length).toBe(SLUG_MAX);
  });
});

describe('slugSchema', () => {
  it('takes lower-case words joined by single dashes, up to 60 characters', () => {
    expect(slugSchema.safeParse('honda-lead').success).toBe(true);
    for (const bad of ['Honda Lead', '-a', 'a-', 'a--b', '', 'a'.repeat(SLUG_MAX + 1)]) {
      expect(slugSchema.safeParse(bad).success).toBe(false);
    }
  });
});
