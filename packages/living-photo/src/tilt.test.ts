import { describe, expect, it } from 'vitest';
import {
  BREATH_AMPLITUDE,
  BREATH_PERIOD_S,
  breathingTilt,
  recentre,
  tiltFromDrag,
  tiltFromOrientation,
  tiltFromPointer,
} from './tilt';

const RECT = { left: 100, top: 0, width: 100, height: 100 };

describe('tiltFromPointer', () => {
  it('is level at the centre of the frame', () => {
    expect(tiltFromPointer(150, 50, RECT)).toEqual({ x: 0, y: 0 });
  });

  it('is fully tilted at the edges', () => {
    expect(tiltFromPointer(200, 50, RECT).x).toBe(1);
    expect(tiltFromPointer(100, 50, RECT).x).toBe(-1);
    expect(tiltFromPointer(150, 100, RECT).y).toBe(1);
  });

  it('clamps outside the frame', () => {
    expect(tiltFromPointer(900, -500, RECT)).toEqual({ x: 1, y: -1 });
    expect(tiltFromPointer(-900, 500, RECT)).toEqual({ x: -1, y: 1 });
  });

  it('is level for a frame with no size', () => {
    expect(tiltFromPointer(10, 10, { left: 0, top: 0, width: 0, height: 0 })).toEqual({
      x: 0,
      y: 0,
    });
  });
});

describe('tiltFromDrag', () => {
  it('turns a drag across half the frame into half the tilt', () => {
    expect(tiltFromDrag(100, 150, 200, { x: 0, y: 0 }).x).toBe(0.5);
  });

  it('adds to the tilt the drag started from and keeps its y', () => {
    expect(tiltFromDrag(100, 50, 200, { x: 0.25, y: 0.5 })).toEqual({ x: -0.25, y: 0.5 });
  });

  it('clamps a long drag', () => {
    expect(tiltFromDrag(0, 1000, 200, { x: 0, y: 0 }).x).toBe(1);
  });
});

describe('tiltFromOrientation', () => {
  it('is null when the device does not report its orientation', () => {
    expect(tiltFromOrientation(null, null)).toBeNull();
    expect(tiltFromOrientation(10, null)).toBeNull();
  });

  it('turns a sideways tilt into x', () => {
    expect(tiltFromOrientation(0, 45)?.x).toBe(1);
    expect(tiltFromOrientation(0, -45)?.x).toBe(-1);
    expect(tiltFromOrientation(0, 0)?.x).toBe(0);
  });
});

describe('recentre', () => {
  it('drifts the rest pose toward the current reading', () => {
    const rest = recentre({ x: 0, y: 0 }, { x: 1, y: -1 }, 0.5);
    expect(rest.x).toBeGreaterThan(0);
    expect(rest.x).toBeLessThan(1);
    expect(rest.y).toBeLessThan(0);
  });

  it('does not move without time', () => {
    expect(recentre({ x: 0.2, y: 0 }, { x: 1, y: 1 }, 0)).toEqual({ x: 0.2, y: 0 });
  });
});

describe('breathingTilt', () => {
  it('repeats every period', () => {
    expect(BREATH_PERIOD_S).toBe(6);
    expect(breathingTilt(0)).toEqual(breathingTilt(6));
    expect(breathingTilt(1.5)).toEqual(breathingTilt(7.5));
  });

  it('stays within a small amplitude', () => {
    expect(BREATH_AMPLITUDE).toBe(0.25);
    for (let t = 0; t < BREATH_PERIOD_S; t += 0.1) {
      const tilt = breathingTilt(t);
      expect(Math.abs(tilt.x)).toBeLessThanOrEqual(0.25);
      expect(Math.abs(tilt.y)).toBeLessThanOrEqual(0.25);
    }
  });

  it('starts level, so it eases in from rest', () => {
    expect(breathingTilt(0)).toEqual({ x: 0, y: 0 });
  });
});
