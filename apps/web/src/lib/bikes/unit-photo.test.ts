import type { BikeColor } from '@motorent/contracts/bike-colors';
import { describe, expect, it } from 'vitest';
import type { ModelPhoto } from '~/lib/photos/model-photos';
import { unitPhoto } from './unit-photo';

const photo = (src: string, color: BikeColor | null): ModelPhoto => ({
  src,
  depthSrc: null,
  width: null,
  height: null,
  color,
});
const white = photo('white', 'WHITE');
const shared = photo('shared', null);
const red = photo('red', 'RED');
const redAgain = photo('red-again', 'RED');

describe('unitPhoto', () => {
  it('is the first photo of the colour, wherever it stands', () => {
    expect(unitPhoto([shared, white, red, redAgain], 'RED')).toBe(red);
  });

  it('is a photo that serves every colour when the colour has none', () => {
    expect(unitPhoto([white, shared, red], 'GREEN')).toBe(shared);
  });

  it('is never a photo of another colour', () => {
    expect(unitPhoto([white, red], 'GREEN')).toBeNull();
    expect(unitPhoto([white, red], null)).toBeNull();
    expect(unitPhoto([], 'RED')).toBeNull();
  });

  it('is a photo of no colour for a bike of unknown colour', () => {
    expect(unitPhoto([red, shared], null)).toBe(shared);
  });
});
