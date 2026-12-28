import { describe, expect, it } from 'vitest';
import { formatScore, GOOGLE_RATING_MAX_STARS, googleRatingView } from './google-rating';

describe('googleRatingView', () => {
  it('gives the score with one decimal and the count, as the language writes numbers', () => {
    expect(googleRatingView({ stars: 4.8, reviewCount: 1200 }, 'en')).toMatchObject({
      stars: '4.8',
      count: '1,200',
    });
    expect(googleRatingView({ stars: 5, reviewCount: 3 }, 'en').stars).toBe('5.0');
    const french = googleRatingView({ stars: 4.8, reviewCount: 1200 }, 'fr');
    expect(french.stars).toBe('4,8');
    expect(french.count).toBe(new Intl.NumberFormat('fr').format(1200));
  });

  it('fills the stars by the score', () => {
    const fill = (stars: number) => googleRatingView({ stars, reviewCount: 3 }, 'en').fillPercent;
    expect(fill(4.8)).toBeCloseTo(96);
    expect(fill(3.4)).toBeCloseTo(68);
    expect(fill(GOOGLE_RATING_MAX_STARS)).toBe(100);
  });
});

describe('formatScore', () => {
  it('always writes one decimal, in the digits and with the separator of the language', () => {
    expect(formatScore(0, 'en')).toBe('0.0');
    expect(formatScore(4.96, 'en')).toBe('5.0');
    expect(formatScore(3.4, 'vi')).toBe('3,4');
  });
});
