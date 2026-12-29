import { describe, expect, it } from 'vitest';
import { type PublicArticleEntry, publicArticleEntrySchema } from './public-articles.js';

const entry: PublicArticleEntry = {
  id: 'art1',
  kind: 'GUIDE',
  locale: 'en',
  page: null,
  modelSlug: null,
  slug: 'riding-in-da-nang',
  title: 'Riding in Da Nang',
  description: 'Roads, parking and fuel.',
  publishedAt: '2026-12-21T03:00:00.000Z',
  formerSlugs: [],
  alternates: { en: 'riding-in-da-nang' },
  cover: { url: 'https://photos.example.com/a.jpg', width: 1600, height: 1067 },
  topic: 'ROAD_TRIPS',
  authorName: 'Test Writer',
  firstPublishedAt: '2026-12-01T03:00:00.000Z',
  readingMinutes: 4,
};

describe('publicArticleEntrySchema', () => {
  it('keeps the cover, or its absence', () => {
    expect(publicArticleEntrySchema.parse(entry)).toEqual(entry);
    expect(publicArticleEntrySchema.parse({ ...entry, cover: null }).cover).toBeNull();
  });

  it('reads an answer without a cover, from an api older than the site', () => {
    // During a deploy, or after the api alone is rolled back: the site must keep its articles.
    const older = publicArticleEntrySchema.omit({ cover: true }).parse(entry);
    expect(older).not.toHaveProperty('cover');
    expect(publicArticleEntrySchema.parse(older)).toEqual({ ...entry, cover: null });
  });

  it('reads an answer without the blog fields, from an api older than the site', () => {
    const older = publicArticleEntrySchema
      .omit({ topic: true, authorName: true, firstPublishedAt: true, readingMinutes: true })
      .parse(entry);
    expect(older).not.toHaveProperty('topic');
    expect(publicArticleEntrySchema.parse(older)).toEqual({
      ...entry,
      topic: null,
      authorName: '',
      firstPublishedAt: null,
      readingMinutes: null,
    });
  });
});
