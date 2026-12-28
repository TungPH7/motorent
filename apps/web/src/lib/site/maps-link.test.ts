import { describe, expect, it } from 'vitest';
import { mapsEmbedUrl, mapsPointUrl, mapsSearchUrl } from './maps-link';

describe('mapsSearchUrl', () => {
  it('encodes accents, spaces, commas and ampersands in the address', () => {
    expect(mapsSearchUrl('1 Bạch Đằng, Hải Châu & Sơn Trà')).toBe(
      'https://www.google.com/maps/search/?api=1&query=1%20B%E1%BA%A1ch%20%C4%90%E1%BA%B1ng%2C%20H%E1%BA%A3i%20Ch%C3%A2u%20%26%20S%C6%A1n%20Tr%C3%A0',
    );
  });
});

describe('mapsEmbedUrl', () => {
  it("shows a point at a zoom level, in the page's language", () => {
    const point = { lat: 16.0544, lng: 108.2022 };
    expect(mapsEmbedUrl(point, 14, 'vi')).toBe(
      'https://www.google.com/maps?q=16.0544,108.2022&z=14&hl=vi&output=embed',
    );
    // Never zh-CN: Google answers it with the edition of its map made for China.
    expect(mapsEmbedUrl(point, 14, 'zh')).toContain('&hl=zh-Hans&');
  });
});

describe('mapsPointUrl', () => {
  it('searches Google Maps for the coordinates', () => {
    expect(mapsPointUrl({ lat: 16.0544, lng: 108.2022 })).toBe(
      'https://www.google.com/maps/search/?api=1&query=16.0544,108.2022',
    );
  });
});
