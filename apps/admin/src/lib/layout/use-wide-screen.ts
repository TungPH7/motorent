import { useSyncExternalStore } from 'react';

/** Wider than --bp-md (760px), where the dock leaves the bottom of the screen. */
const WIDE_QUERY = '(min-width: 761px)';

const media = (): MediaQueryList | null =>
  typeof window.matchMedia === 'function' ? window.matchMedia(WIDE_QUERY) : null;

function subscribe(onChange: () => void): () => void {
  const list = media();
  list?.addEventListener('change', onChange);
  return () => list?.removeEventListener('change', onChange);
}

/** True on a laptop-wide screen; false on a phone (and where the browser cannot tell). */
export function useWideScreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => media()?.matches ?? false,
    () => false,
  );
}
