import {
  firstTitled,
  firstVisiblePhotoId,
  isStale,
  seenAfterSave,
  translationStatus,
} from './articles.rules';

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

describe('seenAfterSave', () => {
  it('never goes above the revision the saver saw, nor above the current one', () => {
    expect(seenAfterSave(1, 2, 5)).toBe(2);
    expect(seenAfterSave(1, 9, 5)).toBe(5);
  });

  it('never goes back below what the tab had already seen', () => {
    expect(seenAfterSave(4, 2, 5)).toBe(4);
  });

  it('leaves an existing tab alone when the saver sent nothing', () => {
    expect(seenAfterSave(1, undefined, 5)).toBe(1);
  });

  it('starts a new tab at what was seen, or at the current revision without it', () => {
    expect(seenAfterSave(null, 2, 5)).toBe(2);
    expect(seenAfterSave(null, undefined, 5)).toBe(5);
  });
});

describe('firstTitled', () => {
  it('skips an empty Vietnamese title for the next tab in order', () => {
    const tabs = [
      { locale: 'fr', title: 'Le guide' },
      { locale: 'en', title: 'The guide' },
      { locale: 'vi', title: '  ' },
    ];
    expect(firstTitled(tabs)?.locale).toBe('en');
  });

  it('prefers Vietnamese when it has a title', () => {
    expect(
      firstTitled([
        { locale: 'en', title: 'The guide' },
        { locale: 'vi', title: 'Cẩm nang' },
      ])?.locale,
    ).toBe('vi');
  });

  it('falls back to the first tab when none has a title', () => {
    expect(
      firstTitled([
        { locale: 'en', title: '' },
        { locale: 'vi', title: '' },
      ])?.locale,
    ).toBe('vi');
  });
});

describe('firstVisiblePhotoId', () => {
  it('picks the first id in reading order that is visible', () => {
    expect(firstVisiblePhotoId(['a', 'b', 'c'], new Set(['c', 'b']))).toBe('b');
  });

  it('is null when none is visible', () => {
    expect(firstVisiblePhotoId(['a', 'b'], new Set(['z']))).toBeNull();
    expect(firstVisiblePhotoId([], new Set(['a']))).toBeNull();
  });
});
