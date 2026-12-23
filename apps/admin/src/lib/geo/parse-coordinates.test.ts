import { describe, expect, it } from 'vitest';
import { parseCoordinates } from './parse-coordinates';

const POINT = { lat: 16.0544, lng: 108.2022 };

describe('parseCoordinates', () => {
  it('reads two numbers split by a comma', () => {
    expect(parseCoordinates('16.0544, 108.2022')).toEqual(POINT);
  });

  it('reads two numbers split by a space', () => {
    expect(parseCoordinates('16.0544 108.2022')).toEqual(POINT);
  });

  it('prefers the @ form of a Google Maps link', () => {
    expect(
      parseCoordinates(
        'https://www.google.com/maps/place/X/@16.0544,108.2022,15z/data=!3d16.0601!4d108.2101',
      ),
    ).toEqual(POINT);
  });

  it('reads the !3d!4d form of a Google Maps link', () => {
    expect(
      parseCoordinates('https://www.google.com/maps/place/X/data=!3d16.0601!4d108.2101'),
    ).toEqual({ lat: 16.0601, lng: 108.2101 });
  });

  it('does not swap latitude and longitude', () => {
    expect(parseCoordinates('108.2022, 16.0544')).toBeNull();
  });

  it('refuses a short link', () => {
    expect(parseCoordinates('https://maps.app.goo.gl/abc123')).toBeNull();
  });

  it('refuses a single number', () => {
    expect(parseCoordinates('16.0544')).toBeNull();
  });
});
