import { describe, expect, it } from 'vitest';
import { MAP_MAX_ZOOM, MAP_MIN_ZOOM, MAP_ZOOM_CHOICES, geoPointSchema } from './geo.js';

describe('geoPointSchema', () => {
  it('accepts a point on Earth', () => {
    expect(geoPointSchema.parse({ lat: 16.0544, lng: 108.2022 })).toEqual({
      lat: 16.0544,
      lng: 108.2022,
    });
  });

  it('refuses a latitude out of range', () => {
    expect(geoPointSchema.safeParse({ lat: 108.2022, lng: 16.0544 }).success).toBe(false);
  });

  it('refuses a number that is not finite', () => {
    expect(geoPointSchema.safeParse({ lat: 16, lng: Number.POSITIVE_INFINITY }).success).toBe(
      false,
    );
    expect(geoPointSchema.safeParse({ lat: Number.NaN, lng: 108 }).success).toBe(false);
  });

  it('refuses unknown keys', () => {
    expect(geoPointSchema.safeParse({ lat: 16, lng: 108, zoom: 3 }).success).toBe(false);
  });
});

describe('map zoom', () => {
  it('keeps every choice inside the allowed range', () => {
    for (const zoom of Object.values(MAP_ZOOM_CHOICES)) {
      expect(zoom).toBeGreaterThanOrEqual(MAP_MIN_ZOOM);
      expect(zoom).toBeLessThanOrEqual(MAP_MAX_ZOOM);
    }
  });
});
