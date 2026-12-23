import { describe, expect, it } from 'vitest';
import { mapsPointUrl, mapsSearchUrl } from './maps-link';

describe('mapsSearchUrl', () => {
  it('encodes accents, spaces, commas and ampersands in the address', () => {
    expect(mapsSearchUrl('1 Bạch Đằng, Hải Châu & Sơn Trà')).toBe(
      'https://www.google.com/maps/search/?api=1&query=1%20B%E1%BA%A1ch%20%C4%90%E1%BA%B1ng%2C%20H%E1%BA%A3i%20Ch%C3%A2u%20%26%20S%C6%A1n%20Tr%C3%A0',
    );
  });
});

describe('mapsPointUrl', () => {
  it('searches Google Maps for the coordinates', () => {
    expect(mapsPointUrl({ lat: 16.0544, lng: 108.2022 })).toBe(
      'https://www.google.com/maps/search/?api=1&query=16.0544,108.2022',
    );
  });
});
