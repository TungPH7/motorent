import { EMPTY_ARTICLE_BODY } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { articleFixture, translationFixture } from '~/testing/article-fixtures';
import { EMPTY_TRANSLATION, valuesOf } from './editor-values';
import { isTabDirty, mergeServerArticle, tabStatesOf } from './tab-states';

describe('tabStatesOf', () => {
  it('has a state for every language, empty for the ones nobody wrote', () => {
    const states = tabStatesOf(articleFixture([translationFixture('vi', { revision: 4 })]));
    expect(states.vi).toMatchObject({ revision: 4, status: 'DRAFT' });
    expect(states.ko).toEqual({
      values: EMPTY_TRANSLATION,
      revision: null,
      seenViRevision: 1,
      status: null,
      stale: false,
      live: null,
    });
  });
});

describe('isTabDirty', () => {
  it('compares a saved tab with what was saved', () => {
    const state = tabStatesOf(articleFixture([translationFixture('vi')])).vi;
    expect(isTabDirty(state, state.values)).toBe(false);
    expect(isTabDirty(state, { ...state.values, description: 'x' })).toBe(true);
    expect(isTabDirty(state, { ...state.values, slug: 'other' })).toBe(true);
  });

  it('does not count an address alone on a tab nobody saved', () => {
    const state = tabStatesOf(null).ko;
    expect(isTabDirty(state, { ...EMPTY_TRANSLATION, slug: 'from-english' })).toBe(false);
    expect(isTabDirty(state, { ...EMPTY_TRANSLATION, title: 'x' })).toBe(true);
    expect(
      isTabDirty(state, {
        ...EMPTY_TRANSLATION,
        body: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }],
        },
      }),
    ).toBe(true);
    expect(isTabDirty(state, { ...EMPTY_TRANSLATION, body: EMPTY_ARTICLE_BODY })).toBe(false);
  });
});

describe('mergeServerArticle', () => {
  it("restarts the saved tab and leaves the other tabs' revisions alone", () => {
    const before = tabStatesOf(
      articleFixture([
        translationFixture('vi', { revision: 1 }),
        translationFixture('en', { revision: 7 }),
      ]),
    );
    const after = mergeServerArticle(
      before,
      articleFixture([
        translationFixture('vi', { revision: 2, title: 'Mới' }),
        translationFixture('en', { revision: 8, stale: true, status: 'CHANGED' }),
      ]),
      'vi',
    );
    expect(after.vi.revision).toBe(2);
    expect(after.vi.values).toEqual(valuesOf(translationFixture('vi', { title: 'Mới' })));
    expect(after.en).toMatchObject({ revision: 7, stale: true, status: 'CHANGED' });
    expect(after.en.values).toBe(before.en.values);
  });

  it("keeps each tab's seen Vietnamese revision, and renews the saved tab's", () => {
    const before = tabStatesOf(
      articleFixture(
        [translationFixture('vi', { revision: 1 }), translationFixture('en', { revision: 1 })],
        { viRevision: 2 },
      ),
    );
    const after = mergeServerArticle(
      before,
      articleFixture(
        [translationFixture('vi', { revision: 2 }), translationFixture('en', { revision: 1 })],
        { viRevision: 3 },
      ),
      'vi',
    );
    expect(after.vi.seenViRevision).toBe(3);
    expect(after.en.seenViRevision).toBe(2);
  });
});
