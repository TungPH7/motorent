import { describe, expect, it } from 'vitest';
import { formatCoordinates } from './format-coordinates';
import { parseCoordinates } from './parse-coordinates';

describe('formatCoordinates', () => {
  it('writes latitude first, and parseCoordinates reads it back', () => {
    const point = { lat: 16.0544, lng: 108.2022 };
    expect(formatCoordinates(point)).toBe('16.0544, 108.2022');
    expect(parseCoordinates(formatCoordinates(point))).toEqual(point);
  });
});
