import { describe, expect, it } from 'vitest';
import { BIKE_COLORS, bikeColorSchema } from './bike-colors.js';

describe('bike colours', () => {
  it('is the fixed list of thirteen', () => {
    expect(BIKE_COLORS).toEqual([
      'RED',
      'WHITE',
      'BLACK',
      'GREY',
      'SILVER',
      'BLUE',
      'GREY_BLUE',
      'GREEN',
      'YELLOW',
      'ORANGE',
      'BROWN',
      'PINK',
      'CREAM',
    ]);
  });

  it('takes a code, never typed words', () => {
    expect(bikeColorSchema.safeParse('RED').success).toBe(true);
    expect(bikeColorSchema.safeParse('Đỏ').success).toBe(false);
    expect(bikeColorSchema.safeParse('red').success).toBe(false);
  });
});
