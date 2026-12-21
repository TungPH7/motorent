import { describe, expect, it } from 'vitest';
import { EMPTY_ARTICLE_BODY, articleBodySchema } from './article-body.js';
import {
  ARTICLE_SLUG_MAX,
  PREVIEW_TOKEN_TTL_MS,
  PUBLISH_PROBLEM_CODES,
  articleSlugSchema,
  createArticleRequestSchema,
  publishProblems,
  saveTranslationRequestSchema,
} from './articles.js';

const fullBody = articleBodySchema.parse({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }],
});

describe('articleSlugSchema', () => {
  it('takes Latin lower case, digits and dashes only', () => {
    expect(articleSlugSchema.safeParse('da-nang-2').success).toBe(true);
    expect(articleSlugSchema.safeParse('Da-Nang').success).toBe(false);
    expect(articleSlugSchema.safeParse('đà-nẵng').success).toBe(false);
  });

  it('stops at 80 characters', () => {
    expect(ARTICLE_SLUG_MAX).toBe(80);
    expect(articleSlugSchema.safeParse('a'.repeat(80)).success).toBe(true);
    expect(articleSlugSchema.safeParse('a'.repeat(81)).success).toBe(false);
  });
});

describe('saveTranslationRequestSchema', () => {
  it('lets a draft lack its words', () => {
    const draft = {
      baseRevision: null,
      title: '',
      slug: '',
      description: '',
      body: EMPTY_ARTICLE_BODY,
    };
    expect(saveTranslationRequestSchema.safeParse(draft).success).toBe(true);
    expect(
      createArticleRequestSchema.safeParse({ kind: 'GUIDE', locale: 'vi', draft }).success,
    ).toBe(true);
  });

  it('keeps the lengths of title and description', () => {
    const base = {
      baseRevision: 0,
      title: 't',
      slug: '',
      description: 'd',
      body: EMPTY_ARTICLE_BODY,
    };
    expect(
      saveTranslationRequestSchema.safeParse({ ...base, title: 't'.repeat(101) }).success,
    ).toBe(false);
    expect(
      saveTranslationRequestSchema.safeParse({ ...base, description: 'd'.repeat(161) }).success,
    ).toBe(false);
  });
});

describe('saveTranslationRequestSchema seenViRevision', () => {
  const base = {
    baseRevision: 1,
    title: 't',
    slug: '',
    description: 'd',
    body: EMPTY_ARTICLE_BODY,
  };

  it('is optional and keeps a whole number from zero up', () => {
    expect(saveTranslationRequestSchema.safeParse(base).success).toBe(true);
    const parsed = saveTranslationRequestSchema.parse({ ...base, seenViRevision: 3 });
    expect(parsed.seenViRevision).toBe(3);
    expect(saveTranslationRequestSchema.safeParse({ ...base, seenViRevision: 0 }).success).toBe(
      true,
    );
  });

  it('refuses a negative, fractional or non-numeric value', () => {
    for (const seenViRevision of [-1, 1.5, '2', null]) {
      expect(saveTranslationRequestSchema.safeParse({ ...base, seenViRevision }).success).toBe(
        false,
      );
    }
  });
});

describe('publishProblems', () => {
  it('names the four things an empty draft lacks', () => {
    expect(
      publishProblems({ title: '', slug: '', description: ' ', body: EMPTY_ARTICLE_BODY }),
    ).toEqual([
      { field: 'title', code: 'REQUIRED' },
      { field: 'slug', code: 'REQUIRED' },
      { field: 'description', code: 'REQUIRED' },
      { field: 'body', code: 'REQUIRED' },
    ]);
  });

  it('finds nothing wrong with a complete draft', () => {
    expect(publishProblems({ title: 'T', slug: 't', description: 'D', body: fullBody })).toEqual(
      [],
    );
  });

  it('asks for the alt of an image', () => {
    const body = articleBodySchema.parse({
      type: 'doc',
      content: [{ type: 'image', attrs: { photoId: 'p1', alt: '  ', caption: '' } }],
    });
    expect(publishProblems({ title: 'T', slug: 't', description: 'D', body })).toEqual([
      { field: 'body', code: 'ALT_REQUIRED' },
    ]);
  });
});

describe('PREVIEW_TOKEN_TTL_MS', () => {
  it('is one hour', () => {
    expect(PREVIEW_TOKEN_TTL_MS).toBe(60 * 60 * 1000);
  });
});

describe('publish problem codes', () => {
  it('lists the five codes A2 translates', () => {
    expect(Object.values(PUBLISH_PROBLEM_CODES).sort()).toEqual([
      'ALT_REQUIRED',
      'INVALID',
      'PHOTO_MISSING',
      'REQUIRED',
      'SHOP_VALUE_MISSING',
    ]);
  });
});
