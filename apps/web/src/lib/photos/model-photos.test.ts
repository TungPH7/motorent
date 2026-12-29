import { describe, expect, it } from 'vitest';
import { modelPhotoFixture } from '~/testing/msw/public-api';
import { modelPhotoPaths, modelPhotos } from './model-photos';

const BASE = 'https://photos.test/public';

const photo = (url: string, depthUrl: string | null) => ({ ...modelPhotoFixture(url), depthUrl });

describe('modelPhotos', () => {
  it("maps each photo and its depth map to the site's own paths, cover first", () => {
    expect(
      modelPhotos({
        photos: [
          photo(`${BASE}/bike-models/evo/p1.jpg`, `${BASE}/bike-models/evo/p1.depth-a1.png`),
          photo(`${BASE}/bike-models/evo/p2.jpg`, null),
        ],
      }),
    ).toEqual([
      {
        src: '/photos/bike-models/evo/p1.jpg',
        depthSrc: '/photos/bike-models/evo/p1.depth-a1.png',
        width: null,
        height: null,
        color: null,
      },
      {
        src: '/photos/bike-models/evo/p2.jpg',
        depthSrc: null,
        width: null,
        height: null,
        color: null,
      },
    ]);
  });

  it('keeps the photo but drops a depth map the site may not serve', () => {
    expect(
      modelPhotos({
        photos: [
          photo(`${BASE}/bike-models/evo/p1.jpg`, 'https://elsewhere.test/bike-models/evo/d.png'),
          photo(`${BASE}/bike-models/evo/p2.jpg`, `${BASE}/contracts/c1/d.png`),
        ],
      }),
    ).toEqual([
      {
        src: '/photos/bike-models/evo/p1.jpg',
        depthSrc: null,
        width: null,
        height: null,
        color: null,
      },
      {
        src: '/photos/bike-models/evo/p2.jpg',
        depthSrc: null,
        width: null,
        height: null,
        color: null,
      },
    ]);
  });

  it('keeps the size the api measured', () => {
    expect(
      modelPhotos({
        photos: [{ ...photo(`${BASE}/bike-models/evo/p1.jpg`, null), width: 1600, height: 1200 }],
      }),
    ).toEqual([
      {
        src: '/photos/bike-models/evo/p1.jpg',
        depthSrc: null,
        width: 1600,
        height: 1200,
        color: null,
      },
    ]);
  });

  it('says which colour each photo shows, and that a shared one shows none', () => {
    expect(
      modelPhotos({
        photos: [
          { ...photo(`${BASE}/bike-models/evo/p1.jpg`, null), color: 'RED' },
          photo(`${BASE}/bike-models/evo/p2.jpg`, null),
        ],
      }).map(({ color }) => color),
    ).toEqual(['RED', null]);
  });

  it('leaves out a photo the site may not serve, with its depth map', () => {
    expect(
      modelPhotos({
        photos: [
          photo('https://elsewhere.test/bike-models/evo/p1.jpg', `${BASE}/bike-models/evo/d.png`),
        ],
      }),
    ).toEqual([]);
  });
});

describe('modelPhotoPaths', () => {
  it('still lists the photo paths only', () => {
    expect(
      modelPhotoPaths({
        photos: [
          photo(`${BASE}/bike-models/evo/p1.jpg`, `${BASE}/bike-models/evo/p1.depth-a1.png`),
          photo('https://elsewhere.test/bike-models/evo/p2.jpg', null),
        ],
      }),
    ).toEqual(['/photos/bike-models/evo/p1.jpg']);
  });
});
