import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { describe, expect, it, vi } from 'vitest';
import { articleEntryFixture, bikeModelFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { letterStamps } from './letter-stamps';

const BASE = vi.hoisted(() => 'http://s3.test/public');
vi.mock('~/config/env/server-env', () => ({ serverEnv: () => ({ S3_PUBLIC_BASE_URL: BASE }) }));

const model = (slug: string, overrides: Partial<PublicBikeModel> = {}) =>
  bikeModelFixture({
    slug,
    photos: [modelPhotoFixture(`${BASE}/bike-models/${slug}/1.jpg`)],
    ...overrides,
  });
const guide = (id: string, origin = BASE) =>
  articleEntryFixture({
    id,
    cover: { url: `${origin}/articles/${id}/1.jpg`, width: 960, height: 540 },
  });
const MODELS = [model('evo'), model('lead'), model('sirius')];
const srcs = (input: Partial<Parameters<typeof letterStamps>[0]>) =>
  letterStamps({ models: MODELS, boxes: {}, guides: [], ...input }).map((stamp) => stamp.photo.src);

describe('letterStamps', () => {
  it('takes bikes and covers in the order of the drawing: two bikes, a guide, a bike, a guide', () => {
    expect(srcs({ guides: [guide('a'), guide('b'), guide('c')] })).toEqual([
      '/photos/bike-models/evo/1.jpg',
      '/photos/bike-models/lead/1.jpg',
      '/photos/articles/a/1.jpg',
      '/photos/bike-models/sirius/1.jpg',
      '/photos/articles/b/1.jpg',
    ]);
  });

  it('is a shorter round without some of them, and none without any', () => {
    expect(srcs({ models: MODELS.slice(0, 1), guides: [guide('a')] })).toHaveLength(2);
    expect(srcs({ guides: [] })).toHaveLength(3);
    expect(srcs({ models: [], guides: [guide('a')] })).toEqual(['/photos/articles/a/1.jpg']);
    expect(srcs({ models: [] })).toEqual([]);
  });

  it('skips a model with no photo and a cover the site may not serve', () => {
    expect(
      srcs({
        models: [model('evo', { photos: [] }), model('lead')],
        guides: [articleEntryFixture(), guide('x', 'https://elsewhere.test/other'), guide('b')],
      }),
    ).toEqual(['/photos/bike-models/lead/1.jpg', '/photos/articles/b/1.jpg']);
  });

  it('keeps the size of a cover, for the width its photo is fetched at', () => {
    expect(letterStamps({ models: [], boxes: {}, guides: [guide('a')] })).toEqual([
      { kind: 'guide', photo: { src: '/photos/articles/a/1.jpg', width: 960, height: 540 } },
    ]);
  });

  it('gives a bike the colour of its poster, and its place in its photo', () => {
    const src = '/photos/bike-models/lead/1.jpg';
    const box = { width: 10, height: 10, left: 1, top: 1, boxWidth: 8, boxHeight: 8 };
    const stamps = letterStamps({ models: MODELS, boxes: { [src]: box }, guides: [] });
    expect(stamps.map((stamp) => stamp.kind === 'bike' && stamp.palette)).toEqual([
      'yellow',
      'teal',
      'orange',
    ]);
    expect(stamps[0]).toMatchObject({ box: null });
    expect(stamps[1]).toMatchObject({ box });
  });
});
