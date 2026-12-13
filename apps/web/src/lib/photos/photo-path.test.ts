import { describe, expect, it } from 'vitest';
import { photoPath } from './photo-path';

const BASE = 'https://bucket.s3.example/public';

describe('photoPath', () => {
  it('maps a public bucket URL to /photos/<key>', () => {
    expect(photoPath(`${BASE}/bike-models/m1/p1.jpg`, BASE)).toBe('/photos/bike-models/m1/p1.jpg');
    expect(photoPath(`${BASE}/shop/shop/qr.jpg`, `${BASE}/`)).toBe('/photos/shop/shop/qr.jpg');
  });

  it.each([
    ['another origin', 'https://elsewhere.example/public/bike-models/m1/p1.jpg', BASE],
    ['a private prefix', `${BASE}/contracts/c1/p1.jpg`, BASE],
    ['a parent segment', `${BASE}/bike-models/../contracts/p1.jpg`, BASE],
    ['an empty segment', `${BASE}/bike-models//p1.jpg`, BASE],
    ['no base', `${BASE}/bike-models/m1/p1.jpg`, undefined],
  ])('gives nothing for %s', (_, url, base) => {
    expect(photoPath(url, base)).toBeNull();
  });
});
