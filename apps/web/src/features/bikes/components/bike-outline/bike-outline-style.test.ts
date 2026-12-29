import { describe, expect, it } from 'vitest';
import { bikeOutlineStyle } from './bike-outline-style';

const box = { width: 1000, height: 800, left: 50, top: 60, boxWidth: 800, boxHeight: 640 };

describe('bikeOutlineStyle', () => {
  it('lays the map so that its bike fills the box', () => {
    expect(bikeOutlineStyle(box)).toEqual({
      '--outline-mask-size': '125.00% 125.00%',
      // 50 of the 200 left over, 60 of the 160.
      '--outline-mask-place': '25.00% 37.50%',
    });
  });

  it('needs no place for a bike that fills its photo', () => {
    const full = { width: 800, height: 640, left: 0, top: 0, boxWidth: 800, boxHeight: 640 };
    expect(bikeOutlineStyle(full)).toEqual({
      '--outline-mask-size': '100.00% 100.00%',
      '--outline-mask-place': '0.00% 0.00%',
    });
  });
});
