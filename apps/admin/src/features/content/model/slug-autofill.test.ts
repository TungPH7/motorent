import { ARTICLE_SLUG_MAX } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';
import { slugFromTitle } from './slug-autofill';

describe('slugFromTitle', () => {
  it('slugifies the title in vi, en and fr', () => {
    expect(slugFromTitle('Thuê xe máy ở Đà Nẵng', 'vi', null)).toBe('thue-xe-may-o-da-nang');
    expect(slugFromTitle('Renting a scooter', 'en', null)).toBe('renting-a-scooter');
    expect(slugFromTitle('Louer un scooter à Da Nang', 'fr', 'ignored')).toBe(
      'louer-un-scooter-a-da-nang',
    );
  });

  it('cuts at the article limit, not the model limit', () => {
    const slug = slugFromTitle(`${'word '.repeat(30)}end`, 'en', null);
    expect(slug.length).toBeGreaterThan(60);
    expect(slug.length).toBeLessThanOrEqual(ARTICLE_SLUG_MAX);
    expect(slug.endsWith('-')).toBe(false);
  });

  it('takes the English slug in ko, zh and ja, whatever the title', () => {
    for (const locale of ['ko', 'zh', 'ja'] as const) {
      expect(slugFromTitle('오토바이 대여', locale, 'renting-a-scooter')).toBe('renting-a-scooter');
      expect(slugFromTitle('오토바이 대여', locale, null)).toBe('');
    }
  });
});
