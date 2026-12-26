'use client';

import { useMemo, useSyncExternalStore } from 'react';

/** Any part of the element on screen counts: the dock waits until all of it has gone. */
const GIVE_WAY_THRESHOLD = 0;

interface OnScreenStore {
  subscribe: (onChange: () => void) => () => void;
  read: () => boolean;
}

const NO_STORE: OnScreenStore = {
  subscribe: () => () => undefined,
  read: () => false,
};

/**
 * The element's place on screen, as IntersectionObserver reports it. The element is looked up only
 * once subscribed (after the commit), never while rendering: after a client-side navigation the
 * element mounts in the same commit as the dock, so it is not in the document during the render.
 */
function onScreenStore(targetId: string): OnScreenStore {
  // On screen until the first report: the page opens with the element in view.
  let onScreen = true;
  return {
    subscribe(onChange) {
      if (typeof IntersectionObserver === 'undefined') return () => undefined;
      const target = document.getElementById(targetId);
      if (!target) {
        // Nothing to give way to: never hidden for good.
        onScreen = false;
        onChange();
        return () => undefined;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          const latest = entries.at(-1);
          if (!latest) return;
          onScreen = latest.isIntersecting;
          onChange();
        },
        { threshold: GIVE_WAY_THRESHOLD },
      );
      observer.observe(target);
      return () => observer.disconnect();
    },
    // Without an observer the page cannot tell: the dock is never hidden for good.
    read: () => typeof IntersectionObserver !== 'undefined' && onScreen,
  };
}

/**
 * True while the element `targetId` (the home hero) is on screen, so the dock gives way to it.
 * It is true from the first frame, both in the server's HTML (before hydration) and on a client
 * render (a navigation back to the page), so the dock never shows and then slides away over the
 * element. False once the element is gone from the screen or from the page, without
 * IntersectionObserver, and without a target.
 */
export function useGiveWay(targetId: string | undefined): boolean {
  const store = useMemo(
    () => (targetId === undefined ? NO_STORE : onScreenStore(targetId)),
    [targetId],
  );
  return useSyncExternalStore(store.subscribe, store.read, () => targetId !== undefined);
}
