import { describe, expect, it } from 'vitest';
import { photoPath } from './photo-path';

const BASE = 'https://bucket.s3.example/public';

describe('photoPath', () => {
  it('maps a public bucket URL to /photos/<key>', () => {
    expect(photoPath(`${BASE}/bike-models/m1/p1.jpg`, BASE)).toBe('/photos/bike-models/m1/p1.jpg');
    expect(photoPath(`${BASE}/shop/shop/qr.jpg`, `${BASE}/`)).toBe('/photos/shop/shop/qr.jpg');
    expect(photoPath(`${BASE}/articles/a1/p1.jpg`, BASE)).toBe('/photos/articles/a1/p1.jpg');
  });

  it("reads the api's photo URL when the site reaches the bucket at another address", () => {
    // The local stack: the api names S3Mock as the browser sees it, the site by its service name.
    expect(
      photoPath(
        'http://127.0.0.1:9090/motorent-public/bike-models/m1/p1.jpg',
        'http://s3mock:9090/motorent-public',
      ),
    ).toBe('/photos/bike-models/m1/p1.jpg');
  });

  it.each([
    ['another bucket', 'https://bucket.s3.example/private/bike-models/m1/p1.jpg', BASE],
    [
      'a bucket path that only starts the same',
      'https://bucket.s3.example/publicity/bike-models/a.jpg',
      BASE,
    ],
    ['not a URL', 'bike-models/m1/p1.jpg', BASE],
    ['a private prefix', `${BASE}/contracts/c1/p1.jpg`, BASE],
    ['a parent segment', `${BASE}/bike-models/../contracts/p1.jpg`, BASE],
    ['an article path climbing out', `${BASE}/articles/../contracts/p1.jpg`, BASE],
    ['an empty segment', `${BASE}/bike-models//p1.jpg`, BASE],
    ['no base', `${BASE}/bike-models/m1/p1.jpg`, undefined],
  ])('gives nothing for %s', (_, url, base) => {
    expect(photoPath(url, base)).toBeNull();
  });
});
