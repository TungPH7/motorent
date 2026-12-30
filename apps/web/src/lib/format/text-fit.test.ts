import { describe, expect, it } from 'vitest';
import { fittedSize, fittedSpacedSize, heavyCapitalsEm, heavyTextEm, widestWord } from './text-fit';

describe('fittedSize', () => {
  const FIT = { size: 12, units: 6 };

  it('keeps the size for a line that fits', () => {
    expect(fittedSize('DEC 20', FIT)).toBe(12);
    expect(fittedSize('', FIT)).toBe(12);
  });

  it('sets a longer line smaller, in proportion', () => {
    expect(fittedSize('20 THG 12', FIT)).toBe(8);
    // A Chinese, Japanese or Korean letter takes one and a half.
    expect(fittedSize('12月20日', FIT)).toBeCloseTo((12 * 6) / 7);
  });
});

describe('heavyCapitalsEm', () => {
  it('is about as wide as the browser draws the line', () => {
    // Measured in Chromium at weight 900, kerning included.
    expect(heavyCapitalsEm('NOT ACCEPTED')).toBeCloseTo(7.73, 0);
    expect(heavyCapitalsEm('KHÔNG CHẤP NHẬN')).toBeCloseTo(10.23, 0);
    expect(heavyCapitalsEm('使用不可')).toBe(4);
  });

  it('counts a letter with its accents as the letter', () => {
    expect(heavyCapitalsEm('ẤĐÉ')).toBeCloseTo(heavyCapitalsEm('AĐE'));
    expect(heavyCapitalsEm('인정')).toBe(2);
  });
});

describe('fittedSpacedSize', () => {
  const FIT = { size: 20, units: 9, spacing: 1.5, width: 118 };

  it('keeps the size of the fit where the line has room', () => {
    expect(fittedSpacedSize('使用不可', FIT)).toBe(20);
    expect(fittedSpacedSize('', FIT)).toBe(20);
  });

  it('counts the letter spacing, which does not shrink with the letters', () => {
    const size = fittedSpacedSize('NOT ACCEPTED', FIT);
    expect(size).toBe(13);
    expect(heavyCapitalsEm('NOT ACCEPTED') * size + 11 * FIT.spacing).toBeLessThanOrEqual(118);
    expect(fittedSpacedSize('NOT ACCEPTED', { ...FIT, spacing: 0 })).toBeGreaterThan(size);
  });
});

describe('heavyTextEm', () => {
  it('is about as wide as the browser draws the line, in small letters too', () => {
    // Measured in Chromium at weight 900, kerning included.
    const measured = {
      'Travel guides': 6.82,
      'Guides de voyage': 8.95,
      'Cẩm nang du lịch': 8.83,
      'Licence and law': 8.11,
      'Permis et code de la route': 13.27,
      'Ăn chơi Đà Nẵng': 8.37,
      // The horn of a small ơ and ư widens the letter; two of them on one line ran past the page.
      'Luật và giấy tờ': 7.49,
      'đường nước': 6.26,
    };
    for (const [text, em] of Object.entries(measured)) {
      expect(heavyTextEm(text) / em, text).toBeGreaterThan(0.99);
      expect(heavyTextEm(text) / em, text).toBeLessThan(1.04);
    }
    expect(heavyTextEm('旅行ガイド')).toBe(5);
  });
});

describe('widestWord', () => {
  it('is the word a narrow line must hold: the widest, not the longest', () => {
    expect(widestWord('Guides de voyage')).toBe('voyage');
    expect(widestWord('million mammoth')).toBe('mammoth');
    expect(widestWord('Twist-and-go')).toBe('Twist-');
    expect(widestWord('旅行ガイド')).toBe('旅行ガイド');
    expect(widestWord('')).toBe('');
  });
});

describe('the figures and marks of a heavy title', () => {
  it('are as narrow as they are drawn, not as wide as a square letter', () => {
    expect(heavyTextEm('496')).toBeCloseTo(1.869);
    expect(heavyTextEm('?')).toBeCloseTo(0.611);
    expect(heavyTextEm('…')).toBe(1);
  });

  it('are so for the spaces and the hyphen that do not break a line, too', () => {
    expect(heavyTextEm('\u00a0')).toBe(heavyTextEm(' '));
    expect(heavyTextEm('\u202f')).toBeCloseTo(0.109);
    expect(heavyTextEm('\u2011')).toBeCloseTo(0.333);
  });

  it('stay with their word where a line cannot break before them', () => {
    expect(widestWord('Vietnam\u00a0?')).toBe('Vietnam\u00a0?');
    expect(widestWord('Oui «\u202fNam\u202f» non')).toBe('«\u202fNam\u202f»');
  });
});
