import { describe, expect, it } from 'vitest';
import { EMPTY_ARTICLE_BODY, articleBodySchema } from './article-body.js';
import {
  ARTICLE_SLUG_MAX,
  BACK_TRANSLATED_LOCALES,
  type ArticleTarget,
  PREVIEW_TOKEN_TTL_MS,
  ARTICLE_KIND_RULES,
  PUBLISH_PROBLEM_CODES,
  SITE_PAGES,
  articleTargetSchema,
  articleSlugSchema,
  createArticleRequestSchema,
  publishProblems,
  saveTranslationRequestSchema,
  GUIDE_AUTHOR_MAX,
  GUIDE_TOPICS,
  guideDetailsSchema,
  type GuideDetails,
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
      createArticleRequestSchema.safeParse({ target: { kind: 'GUIDE' }, locale: 'vi', draft })
        .success,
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

const GUIDE: ArticleTarget = { kind: 'GUIDE' };
const ABOUT: ArticleTarget = { kind: 'PAGE', page: 'ABOUT' };
const FAQ: ArticleTarget = { kind: 'PAGE', page: 'FAQ' };
const FILED: GuideDetails = { topic: 'ROAD_TRIPS', authorName: '' };

describe('publishProblems', () => {
  it('names the four things an empty draft lacks', () => {
    expect(
      publishProblems(
        { title: '', slug: '', description: ' ', body: EMPTY_ARTICLE_BODY },
        GUIDE,
        FILED,
      ),
    ).toEqual([
      { field: 'title', code: 'REQUIRED' },
      { field: 'slug', code: 'REQUIRED' },
      { field: 'description', code: 'REQUIRED' },
      { field: 'body', code: 'REQUIRED' },
    ]);
  });

  it('finds nothing wrong with a complete draft', () => {
    expect(
      publishProblems({ title: 'T', slug: 't', description: 'D', body: fullBody }, GUIDE, FILED),
    ).toEqual([]);
  });

  it('asks for the alt of an image', () => {
    const body = articleBodySchema.parse({
      type: 'doc',
      content: [{ type: 'image', attrs: { photoId: 'p1', alt: '  ', caption: '' } }],
    });
    expect(
      publishProblems({ title: 'T', slug: 't', description: 'D', body }, GUIDE, FILED),
    ).toEqual([{ field: 'body', code: 'ALT_REQUIRED' }]);
  });

  it('asks for the title of a video and the label of a map', () => {
    const body = articleBodySchema.parse({
      type: 'doc',
      content: [
        { type: 'video', attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title: '  ' } },
        { type: 'map', attrs: { lat: 16, lng: 108, zoom: 14, label: '' } },
      ],
    });
    expect(
      publishProblems({ title: 'T', slug: 't', description: 'D', body }, GUIDE, FILED),
    ).toEqual([
      { field: 'body', code: 'VIDEO_TITLE_REQUIRED' },
      { field: 'body', code: 'MAP_LABEL_REQUIRED' },
    ]);
  });

  it('asks a page for a title but not a slug', () => {
    expect(
      publishProblems({ title: '', slug: '', description: 'D', body: fullBody }, ABOUT, null),
    ).toEqual([{ field: 'title', code: 'REQUIRED' }]);
  });

  it('asks a model description for neither a title nor a slug', () => {
    expect(
      publishProblems(
        { title: '', slug: '', description: 'D', body: fullBody },
        { kind: 'MODEL', modelId: 'm1' },
        null,
      ),
    ).toEqual([]);
  });

  it('asks the FAQ for a question, a level 2 heading at the top', () => {
    const draft = { title: 'FAQ', slug: '', description: 'D', body: fullBody };
    expect(publishProblems(draft, FAQ, null)).toEqual([
      { field: 'body', code: 'QUESTION_REQUIRED' },
    ]);
    const asked = articleBodySchema.parse({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Why?' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Because.' }] },
      ],
    });
    expect(publishProblems({ ...draft, body: asked }, FAQ, null)).toEqual([]);
    expect(publishProblems(draft, ABOUT, null)).toEqual([]);
  });

  it('asks a guide for its topic, and only a guide', () => {
    const draft = { title: 'T', slug: 't', description: 'D', body: fullBody };
    const problem = [{ field: 'topic', code: 'TOPIC_REQUIRED' }];
    expect(publishProblems(draft, GUIDE, { topic: null, authorName: 'Test Writer' })).toEqual(
      problem,
    );
    expect(publishProblems(draft, GUIDE, null)).toEqual(problem);
    expect(publishProblems(draft, ABOUT, null)).toEqual([]);
  });
});

describe('guideDetailsSchema', () => {
  it('takes one of the four topics, or none yet', () => {
    expect(GUIDE_TOPICS).toEqual(['ROAD_TRIPS', 'LICENCE_LAW', 'RENTING_RIDING', 'FOOD_OUT']);
    for (const topic of [...GUIDE_TOPICS, null]) {
      expect(guideDetailsSchema.parse({ topic, authorName: '' })).toEqual({
        topic,
        authorName: '',
      });
    }
    expect(guideDetailsSchema.safeParse({ topic: 'NEWS', authorName: '' }).success).toBe(false);
  });

  it('trims the author name, holds it to 60 characters and takes no other field', () => {
    const details = { topic: null, authorName: '  Test Writer  ' };
    expect(guideDetailsSchema.parse(details).authorName).toBe('Test Writer');
    expect(GUIDE_AUTHOR_MAX).toBe(60);
    const long = (length: number) => ({ topic: null, authorName: 'a'.repeat(length) });
    expect(guideDetailsSchema.safeParse(long(60)).success).toBe(true);
    expect(guideDetailsSchema.safeParse(long(61)).success).toBe(false);
    expect(guideDetailsSchema.safeParse({ ...details, extra: 1 }).success).toBe(false);
  });
});

describe('PREVIEW_TOKEN_TTL_MS', () => {
  it('is one hour', () => {
    expect(PREVIEW_TOKEN_TTL_MS).toBe(60 * 60 * 1000);
  });
});

describe('publish problem codes', () => {
  it('lists the nine codes A2 translates', () => {
    expect(Object.values(PUBLISH_PROBLEM_CODES).sort()).toEqual([
      'ALT_REQUIRED',
      'INVALID',
      'MAP_LABEL_REQUIRED',
      'PHOTO_MISSING',
      'QUESTION_REQUIRED',
      'REQUIRED',
      'SHOP_VALUE_MISSING',
      'TOPIC_REQUIRED',
      'VIDEO_TITLE_REQUIRED',
    ]);
  });
});

describe('articleTargetSchema', () => {
  it('needs the page for a page and the model id for a model', () => {
    expect(articleTargetSchema.safeParse({ kind: 'GUIDE' }).success).toBe(true);
    expect(articleTargetSchema.safeParse({ kind: 'PAGE' }).success).toBe(false);
    expect(articleTargetSchema.safeParse({ kind: 'PAGE', page: 'ABOUT' }).success).toBe(true);
    expect(articleTargetSchema.safeParse({ kind: 'PAGE', page: 'HOME' }).success).toBe(false);
    expect(articleTargetSchema.safeParse({ kind: 'MODEL' }).success).toBe(false);
    expect(articleTargetSchema.safeParse({ kind: 'MODEL', modelId: 'clx1' }).success).toBe(true);
  });

  it('lists the five site pages in order', () => {
    expect(SITE_PAGES).toEqual(['ABOUT', 'CONTACT', 'FAQ', 'TERMS', 'PRIVACY']);
  });
});

describe('ARTICLE_KIND_RULES', () => {
  it('gives only guides a slug and only model descriptions no title', () => {
    expect(ARTICLE_KIND_RULES.GUIDE).toEqual({ slug: true, title: true });
    expect(ARTICLE_KIND_RULES.PAGE).toEqual({ slug: false, title: true });
    expect(ARTICLE_KIND_RULES.MODEL).toEqual({ slug: false, title: false });
  });
});

describe('saveTranslationRequestSchema backTranslation', () => {
  const base = {
    baseRevision: 1,
    title: 't',
    slug: '',
    description: 'd',
    body: EMPTY_ARTICLE_BODY,
  };

  it('names the locales that have one', () => {
    expect(BACK_TRANSLATED_LOCALES).toEqual(['ko', 'zh', 'ja', 'fr']);
  });

  it('takes a string, null or nothing, up to 20,000 characters', () => {
    expect(saveTranslationRequestSchema.safeParse(base).success).toBe(true);
    expect(saveTranslationRequestSchema.safeParse({ ...base, backTranslation: null }).success).toBe(
      true,
    );
    expect(
      saveTranslationRequestSchema.safeParse({ ...base, backTranslation: 'x'.repeat(20_000) })
        .success,
    ).toBe(true);
    expect(
      saveTranslationRequestSchema.safeParse({ ...base, backTranslation: 'x'.repeat(20_001) })
        .success,
    ).toBe(false);
  });
});
