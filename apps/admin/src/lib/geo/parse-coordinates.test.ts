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

  it('refuses swapped numbers only because the longitude is out of the latitude range', () => {
    expect(parseCoordinates('108.2022, 16.0544')).toBeNull();
  });

  it('reads negative numbers', () => {
    expect(parseCoordinates('-33.8688, 151.2093')).toEqual({ lat: -33.8688, lng: 151.2093 });
    expect(parseCoordinates('https://www.google.com/maps/@-33.86,151.20,15z')).toEqual({
      lat: -33.86,
      lng: 151.2,
    });
  });

  it('reads numbers written as 16. and .5', () => {
    expect(parseCoordinates('16., 108.')).toEqual({ lat: 16, lng: 108 });
    expect(parseCoordinates('.5, .25')).toEqual({ lat: 0.5, lng: 0.25 });
  });

  it('wants the whole text to be the pair', () => {
    expect(parseCoordinates('abc 16.0544, 108.2022')).toBeNull();
    expect(parseCoordinates('16.0544, 108.2022 xyz')).toBeNull();
    expect(parseCoordinates('16.0544, 108.2022, 15')).toBeNull();
  });

  it('refuses a link whose point is out of range', () => {
    expect(parseCoordinates('https://www.google.com/maps/@100,50,15z')).toBeNull();
  });

  it('falls through to the !3d!4d form when the @ form is out of range', () => {
    expect(
      parseCoordinates('https://www.google.com/maps/place/X/@95.0,10.0,15z/data=!3d16.06!4d108.21'),
    ).toEqual({ lat: 16.06, lng: 108.21 });
  });

  it('refuses a short link', () => {
    expect(parseCoordinates('https://maps.app.goo.gl/abc123')).toBeNull();
  });

  it('refuses a single number', () => {
    expect(parseCoordinates('16.0544')).toBeNull();
  });
});
