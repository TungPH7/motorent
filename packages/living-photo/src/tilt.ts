/** Where the viewer looks from: x to the right, y downward, each in [-1, 1]; 0 is straight on. */
export interface Tilt {
  x: number;
  y: number;
}

export const LEVEL: Tilt = { x: 0, y: 0 };

/** Idle breathing: one slow sway every 6 s, a quarter of the full tilt. */
export const BREATH_PERIOD_S = 6;
export const BREATH_AMPLITUDE = 0.25;
/** The breathing's vertical bob, as a share of its sway. */
const BREATH_BOB = 0.35;

/** A device turned this far (degrees) from its rest pose gives the full tilt. */
export const ORIENTATION_RANGE_DEG = 30;
/** How a phone is usually held: top tilted away by this much (degrees). */
const ORIENTATION_REST_BETA_DEG = 45;
/** The rest pose follows how the phone is held, with this time constant (s). */
export const ORIENTATION_RECENTRE_S = 4;

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  // `+ 0` turns -0 into 0, so a level tilt is exactly { x: 0, y: 0 }.
  return Math.min(1, Math.max(-1, value)) + 0;
}

export function clampTilt(tilt: Tilt): Tilt {
  return { x: clampUnit(tilt.x), y: clampUnit(tilt.y) };
}

/** A mouse over the frame: its edges are the full tilt, beyond them it stays full. */
export function tiltFromPointer(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): Tilt {
  if (rect.width <= 0 || rect.height <= 0) return { ...LEVEL };
  return clampTilt({
    x: ((clientX - rect.left) / rect.width) * 2 - 1,
    y: ((clientY - rect.top) / rect.height) * 2 - 1,
  });
}

/** A finger dragging sideways: across the whole frame sweeps the whole range (-1 to 1). */
export function tiltFromDrag(startX: number, x: number, width: number, base: Tilt): Tilt {
  if (width <= 0) return clampTilt(base);
  return clampTilt({ x: base.x + ((x - startX) / width) * 2, y: base.y });
}

/** `deviceorientation`: gamma (left/right) gives x, beta (front/back) y; null without a reading. */
export function tiltFromOrientation(beta: number | null, gamma: number | null): Tilt | null {
  if (beta === null || gamma === null) return null;
  return clampTilt({
    x: gamma / ORIENTATION_RANGE_DEG,
    y: (beta - ORIENTATION_REST_BETA_DEG) / ORIENTATION_RANGE_DEG,
  });
}

/**
 * Moves the rest pose toward the current reading (a high-pass filter), so the photo answers to
 * turning the phone, not to how it happens to be held.
 */
export function recentre(rest: Tilt, current: Tilt, dtSeconds: number): Tilt {
  const share = 1 - Math.exp(-Math.max(dtSeconds, 0) / ORIENTATION_RECENTRE_S);
  return { x: rest.x + (current.x - rest.x) * share, y: rest.y + (current.y - rest.y) * share };
}

/** The idle sway: level at 0 s, so it starts from rest; a figure of eight, small and slow. */
export function breathingTilt(seconds: number): Tilt {
  const phase =
    (((seconds % BREATH_PERIOD_S) + BREATH_PERIOD_S) % BREATH_PERIOD_S) / BREATH_PERIOD_S;
  const angle = phase * 2 * Math.PI;
  return clampTilt({
    x: BREATH_AMPLITUDE * Math.sin(angle),
    y: BREATH_AMPLITUDE * BREATH_BOB * Math.sin(angle * 2),
  });
}
