export interface SpringState {
  value: number;
  velocity: number;
}

/** How fast the spring follows (rad/s): about 0.25 s to cover 60 % of a jump, settled in 0.6 s. */
export const SPRING_ANGULAR_FREQUENCY = 8;

/** A longer frame (a stalled tab, a tab coming back) moves the spring as if only this long passed. */
export const MAX_SPRING_STEP_S = 1 / 20;

/**
 * One step of a critically damped spring, solved exactly (not integrated), so it never overshoots
 * from rest and stays stable at any frame rate.
 */
export function stepSpring(state: SpringState, target: number, dtSeconds: number): SpringState {
  const dt = Math.min(Math.max(dtSeconds, 0), MAX_SPRING_STEP_S);
  if (dt === 0) return state;
  const omega = SPRING_ANGULAR_FREQUENCY;
  const offset = state.value - target;
  const drift = state.velocity + offset * omega;
  const decay = Math.exp(-omega * dt);
  return {
    value: target + (offset + drift * dt) * decay,
    velocity: (state.velocity - drift * omega * dt) * decay,
  };
}
