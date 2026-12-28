import { describe, expect, it } from 'vitest';
import { articleCover, articlePhotos } from './article-photos';

const BASE = 'https://photos.test/public';

describe('articlePhotos', () => {
  it("maps each photo of the article to the site's own path, keeping its size", () => {
    expect(
      articlePhotos({
        p1: { url: `${BASE}/articles/a1/p1.jpg`, width: 1600, height: 1200 },
        p2: { url: `${BASE}/articles/a1/p2.jpg`, width: null, height: null },
      }),
    ).toEqual({
      p1: { src: '/photos/articles/a1/p1.jpg', width: 1600, height: 1200 },
      p2: { src: '/photos/articles/a1/p2.jpg', width: null, height: null },
    });
  });

  it('leaves out a photo the site may not serve', () => {
    expect(
      articlePhotos({
        ok: { url: `${BASE}/articles/a1/p1.jpg`, width: 1, height: 1 },
        other: { url: 'https://elsewhere.test/articles/a1/p1.jpg', width: 1, height: 1 },
        private: { url: `${BASE}/contracts/c1/p1.jpg`, width: 1, height: 1 },
      }),
    ).toEqual({ ok: { src: '/photos/articles/a1/p1.jpg', width: 1, height: 1 } });
  });
});

describe('articleCover', () => {
  it("gives a guide's cover from the site's own path, with its size", () => {
    expect(articleCover({ url: `${BASE}/articles/a1/p1.jpg`, width: 1600, height: 1067 })).toEqual({
      src: '/photos/articles/a1/p1.jpg',
      width: 1600,
      height: 1067,
    });
  });

  it('gives none without a cover, or for one the site may not serve', () => {
    expect(articleCover(null)).toBeNull();
    expect(
      articleCover({ url: 'https://elsewhere.test/articles/a1/p1.jpg', width: 1, height: 1 }),
    ).toBeNull();
  });
});
