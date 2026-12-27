'use client';

import { useCallback, useEffect, useState, type RefCallback } from 'react';

/**
 * How near the viewport the story's sentinel comes before the story mounts: half a screen below
 * it. Far enough ahead that a reader scrolling down finds the frames there; short of the first
 * screen of Lighthouse's phone (412 × 823) and desktop (1350 × 940), so the story never renders
 * during the page's load (home-first-paint.spec.ts).
 */
export const STORY_MOUNT_MARGIN = '0px 0px 50% 0px';

/**
 * The gate of the home story (plan 5c, rulings P-10 and P-12): closed on the server and at the
 * first client render, so the page loads with no story markup, stylesheet, hydration or layout.
 * It starts watching the sentinel (`ref`) only once the window has loaded: without island photos
 * the sentinel sits right under the hero and would open the gate during the load. Then it opens
 * once the sentinel comes within STORY_MOUNT_MARGIN of the viewport, or at once where the browser
 * has no IntersectionObserver. The first scroll calls `preload`, so the view's chunk is in the
 * cache by the time the gate opens.
 */
export function useStoryGate(preload: () => Promise<unknown>): {
  ref: RefCallback<HTMLElement>;
  open: boolean;
} {
  const [open, setOpen] = useState(false);

  const ref = useCallback<RefCallback<HTMLElement>>((sentinel) => {
    if (sentinel === null) return;
    let observer: IntersectionObserver | undefined;
    const watch = () => {
      if (typeof IntersectionObserver === 'undefined') {
        setOpen(true);
        return;
      }
      const watching = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          watching.disconnect();
          setOpen(true);
        },
        { rootMargin: STORY_MOUNT_MARGIN },
      );
      watching.observe(sentinel);
      observer = watching;
    };
    if (document.readyState === 'complete') watch();
    else window.addEventListener('load', watch, { once: true });
    return () => {
      window.removeEventListener('load', watch);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    // A failed preload is no loss: the gate imports the view again when it opens.
    const warm = () => void preload().catch(() => undefined);
    window.addEventListener('scroll', warm, { passive: true, once: true });
    return () => window.removeEventListener('scroll', warm);
  }, [preload]);

  return { ref, open };
}
