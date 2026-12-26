// @vitest-environment node
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '~/testing/msw/server';
import { bikeModelFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { ogPhotoDataUrl } from './og-photo';

const BASE = 'https://photos.test/public';
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const withPhoto = (url: string) => bikeModelFixture({ photos: [modelPhotoFixture(url)] });

describe('ogPhotoDataUrl', () => {
  it("embeds the model's first photo as a data URL", async () => {
    server.use(
      http.get(`${BASE}/bike-models/lead/1.jpg`, () =>
        HttpResponse.arrayBuffer(JPEG.buffer, { headers: { 'content-type': 'image/jpeg' } }),
      ),
    );
    expect(await ogPhotoDataUrl(withPhoto(`${BASE}/bike-models/lead/1.jpg`), BASE)).toBe(
      `data:image/jpeg;base64,${Buffer.from(JPEG).toString('base64')}`,
    );
  });

  it('draws no photo when the bucket fails, the photo is not public, or there is none', async () => {
    server.use(
      http.get(`${BASE}/bike-models/gone.jpg`, () => new HttpResponse(null, { status: 404 })),
      http.get(`${BASE}/bike-models/page.jpg`, () => HttpResponse.text('<html>')),
    );
    expect(await ogPhotoDataUrl(withPhoto(`${BASE}/bike-models/gone.jpg`), BASE)).toBeNull();
    expect(await ogPhotoDataUrl(withPhoto(`${BASE}/bike-models/page.jpg`), BASE)).toBeNull();
    expect(await ogPhotoDataUrl(withPhoto(`${BASE}/contracts/c1.jpg`), BASE)).toBeNull();
    expect(await ogPhotoDataUrl(bikeModelFixture({ photos: [] }), BASE)).toBeNull();
    expect(await ogPhotoDataUrl(withPhoto(`${BASE}/bike-models/lead/1.jpg`), undefined)).toBeNull();
  });
});
