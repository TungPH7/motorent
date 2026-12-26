import { describe, expect, it } from 'vitest';
import { stepSpring, type SpringState } from './spring';

const REST: SpringState = { value: 0, velocity: 0 };

describe('stepSpring', () => {
  it('reaches the target within a second at 60 frames a second, without overshooting', () => {
    let state = REST;
    let peak = state.value;
    for (let frame = 0; frame < 60; frame += 1) {
      state = stepSpring(state, 1, 1 / 60);
      peak = Math.max(peak, state.value);
    }
    expect(Math.abs(state.value - 1)).toBeLessThan(0.01);
    expect(peak).toBeLessThanOrEqual(1.05);
  });

  it('treats a long frame (a tab coming back) like one of 1/20 s', () => {
    expect(stepSpring(REST, 1, 1)).toEqual(stepSpring(REST, 1, 1 / 20));
  });

  it('stays put when no time passed', () => {
    const moving: SpringState = { value: 0.3, velocity: 2 };
    expect(stepSpring(moving, 1, 0)).toEqual(moving);
    expect(stepSpring(moving, 1, -1)).toEqual(moving);
  });

  it('moves toward a target below the value too', () => {
    const next = stepSpring({ value: 1, velocity: 0 }, -1, 1 / 60);
    expect(next.value).toBeLessThan(1);
    expect(next.velocity).toBeLessThan(0);
  });
});
