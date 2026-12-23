const INTERACTION_EVENTS = [
  'scroll',
  'wheel',
  'pointermove',
  'pointerdown',
  'keydown',
  'touchstart',
] as const;

const waiting = new WeakMap<Window, Promise<void>>();

/**
 * Resolves at the guest's first scroll, move, press or key, and never for a visitor that does
 * nothing (a lab run, a bot). Browser only. Every call for a window shares one promise.
 */
export function whenUserInteracts(target: Window = window): Promise<void> {
  const existing = waiting.get(target);
  if (existing) return existing;
  const promise = new Promise<void>((resolve) => {
    const done = () => {
      for (const name of INTERACTION_EVENTS) target.removeEventListener(name, done);
      resolve();
    };
    for (const name of INTERACTION_EVENTS) target.addEventListener(name, done, { passive: true });
  });
  waiting.set(target, promise);
  return promise;
}
