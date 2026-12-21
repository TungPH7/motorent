import { isStale, translationStatus } from './articles.rules';

describe('translationStatus', () => {
  it('is DRAFT while nothing is live', () => {
    expect(translationStatus({ live: null, revision: 3, publishedRevision: null })).toBe('DRAFT');
  });

  it('is PUBLISHED when the draft is what the web shows', () => {
    expect(translationStatus({ live: { number: 1 }, revision: 2, publishedRevision: 2 })).toBe(
      'PUBLISHED',
    );
  });

  it('is CHANGED when the draft moved on since the publish', () => {
    expect(translationStatus({ live: { number: 1 }, revision: 3, publishedRevision: 2 })).toBe(
      'CHANGED',
    );
  });
});

describe('isStale', () => {
  it('is never true for the Vietnamese tab', () => {
    expect(isStale({ locale: 'vi', viRevisionSeen: 0 }, 5)).toBe(false);
  });

  it('is true for another tab that has not seen the latest Vietnamese revision', () => {
    expect(isStale({ locale: 'en', viRevisionSeen: 1 }, 2)).toBe(true);
  });

  it('is false for another tab that has seen it', () => {
    expect(isStale({ locale: 'en', viRevisionSeen: 2 }, 2)).toBe(false);
  });
});
