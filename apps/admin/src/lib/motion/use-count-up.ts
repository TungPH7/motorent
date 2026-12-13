import { useEffect, useRef, useState } from 'react';

/** How long a figure takes to count to its new value (Vitrea's count-up, 1.1 s). */
export const COUNT_UP_MS = 1100;

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION).matches;

/** Fast first, settling softly (power3.out); never past 1, so never past the target. */
const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3;

/**
 * A figure that counts to `target`: from 0 the first time, then from what it shows. With reduced
 * motion it is simply the target.
 */
export function useCountUp(target: number): number {
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);
  useEffect(() => {
    const from = shownRef.current;
    if (prefersReducedMotion() || from === target) {
      shownRef.current = target;
      return;
    }
    let start: number | null = null;
    let frame = requestAnimationFrame(function step(now: number) {
      start ??= now;
      const progress = Math.min(1, (now - start) / COUNT_UP_MS);
      const value = Math.round(from + (target - from) * easeOutCubic(progress));
      shownRef.current = value;
      setShown(value);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return prefersReducedMotion() ? target : shown;
}
