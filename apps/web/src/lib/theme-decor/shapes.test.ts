import { describe, expect, it } from 'vitest';
import { FIREWORKS_VIEW_BOX, LANTERN_HOOK, MOON_VIEW_BOX, originIn } from './shapes';

describe('originIn', () => {
  it('gives a point of the drawing as percentages of its box', () => {
    expect(originIn(FIREWORKS_VIEW_BOX, { x: 75, y: 30 })).toBe('50% 25%');
    expect(originIn(MOON_VIEW_BOX, LANTERN_HOOK)).toBe('56.36% 0%');
  });

  it('counts from the corner of the view box', () => {
    expect(originIn('10 20 100 50', { x: 10, y: 45 })).toBe('0% 50%');
  });
});
