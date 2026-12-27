'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';

/** How much of the element must be in view before its reveal plays: a third, about. */
export const FIRST_VIEW_THRESHOLD = 0.3;

/** The reader asks for less motion: every reveal stays in its final state. */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Where a time-based reveal stands (spec §5.4): `still`, the final state; `armed`, hidden until
 * seen; `seen`, playing (then done). Views set it as `data-reveal` and their CSS reads it.
 */
export type Reveal = 'still' | 'armed' | 'seen';

/** Calls back when the reader's motion preference changes. */
function subscribeToMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** A reveal may hide and wait: the browser can tell when it is seen, and motion is allowed. */
const canArm = (): boolean =>
  typeof IntersectionObserver !== 'undefined' && !window.matchMedia(REDUCED_MOTION_QUERY).matches;
/** The server shows the final state, and so does a hydrating client's first render. */
const cannotArm = (): boolean => false;

/**
 * A reveal that plays once, the first time the element (`ref`) is FIRST_VIEW_THRESHOLD in view.
 * On the server, and while the client hydrates its HTML, it is `still`, the final state; then
 * (and from the first render of a view the client renders itself, so the element never shows,
 * then hides) it is `armed` where the browser has IntersectionObserver and the reader allows
 * motion. It stays `still` otherwise, so nothing waits on an animation to be read. It turns
 * `seen` at the first intersection and stops observing.
 */
export function useFirstView<T extends Element>(): { ref: RefObject<T | null>; reveal: Reveal } {
  const ref = useRef<T>(null);
  const armed = useSyncExternalStore(subscribeToMotion, canArm, cannotArm);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!armed || seen || element === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const inView = entries.some(
          (entry) => entry.isIntersecting && entry.intersectionRatio >= FIRST_VIEW_THRESHOLD,
        );
        if (!inView) return;
        observer.disconnect();
        setSeen(true);
      },
      { threshold: FIRST_VIEW_THRESHOLD },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [armed, seen]);

  return { ref, reveal: seen ? 'seen' : armed ? 'armed' : 'still' };
}
