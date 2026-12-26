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

/** Whether the page can tell when the element is on screen. */
const canWatch = (targetId: string) =>
  typeof IntersectionObserver !== 'undefined' && document.getElementById(targetId) !== null;

/** The element's place on screen, as IntersectionObserver reports it. */
function onScreenStore(targetId: string): OnScreenStore {
  // On screen until the first report: the page opens with the element in view.
  let onScreen = true;
  return {
    subscribe(onChange) {
      const target = document.getElementById(targetId);
      if (!target || typeof IntersectionObserver === 'undefined') return () => undefined;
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
    // Without an observer, or without the element, nothing is in the way: never hidden for good.
    read: () => canWatch(targetId) && onScreen,
  };
}

/**
 * True while the element `targetId` (the home hero) is on screen, so the dock gives way to it.
 * The server's HTML starts true, so the dock never flashes before the page hydrates. Always false
 * without a target.
 */
export function useGiveWay(targetId: string | undefined): boolean {
  const store = useMemo(
    () => (targetId === undefined ? NO_STORE : onScreenStore(targetId)),
    [targetId],
  );
  return useSyncExternalStore(store.subscribe, store.read, () => targetId !== undefined);
}
