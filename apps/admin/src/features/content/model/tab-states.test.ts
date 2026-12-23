import { EMPTY_ARTICLE_BODY } from '@motorent/contracts/article-body';
import { describe, expect, it } from 'vitest';
import { articleFixture, translationFixture } from '~/testing/article-fixtures';
import { EMPTY_TRANSLATION, valuesOf } from './editor-values';
import { heldViRevision, isTabDirty, mergeServerArticle, tabStatesOf } from './tab-states';

describe('tabStatesOf', () => {
  it('has a state for every language, empty for the ones nobody wrote', () => {
    const states = tabStatesOf(articleFixture([translationFixture('vi', { revision: 4 })]));
    expect(states.vi).toMatchObject({ revision: 4, status: 'DRAFT' });
    expect(states.ko).toEqual({
      values: EMPTY_TRANSLATION,
      revision: null,
      seenViRevision: 1,
      backTranslationRevision: null,
      status: null,
      stale: false,
      live: null,
      bodyUnreadable: false,
    });
  });

  it('marks a tab whose stored body no longer parses, and opens it empty', () => {
    const states = tabStatesOf(articleFixture([translationFixture('vi', { body: null })]));
    expect(states.vi.bodyUnreadable).toBe(true);
    expect(states.vi.values.body).toEqual(EMPTY_TRANSLATION.body);
    expect(states.en.bodyUnreadable).toBe(false);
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

  it('never raises the held Vietnamese revision from a save or reload of another tab', () => {
    const before = tabStatesOf(
      articleFixture(
        [translationFixture('vi', { revision: 1 }), translationFixture('en', { revision: 1 })],
        { viRevision: 5 },
      ),
    );
    // The owner saved the Vietnamese tab elsewhere (6); the translator's en save/reload sees it.
    const answer = articleFixture(
      [translationFixture('vi', { revision: 2 }), translationFixture('en', { revision: 2 })],
      { viRevision: 6 },
    );
    const afterEn = mergeServerArticle(before, answer, 'en');
    expect(heldViRevision(before)).toBe(5);
    expect(heldViRevision(afterEn)).toBe(5);
    expect(heldViRevision(mergeServerArticle(afterEn, answer, 'en'))).toBe(5);
  });

  it("renews the held Vietnamese revision on the Vietnamese tab's own save", () => {
    const before = tabStatesOf(
      articleFixture([translationFixture('vi', { revision: 1 })], { viRevision: 5 }),
    );
    const after = mergeServerArticle(
      before,
      articleFixture([translationFixture('vi', { revision: 2 })], { viRevision: 6 }),
      'vi',
    );
    expect(heldViRevision(after)).toBe(6);
  });
});
