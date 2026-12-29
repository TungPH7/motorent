'use client';

import { useCallback, useEffect, useRef, useState, type RefCallback } from 'react';

/**
 * Where the story's sentinel is when the story mounts: from half a screen below the viewport to
 * anywhere above it. Below: far enough ahead that a reader scrolling down finds the frames there,
 * short of the first screen of Lighthouse's phone (412 × 823) and desktop (1350 × 940), so the
 * story never renders during the page's load (home-first-paint.spec.ts). Above, more than any
 * page's height: a reader who jumps past the sentinel (the End key, a fling), or is below it when
 * the watching starts, gets the story too (ruling P-20).
 */
export const STORY_MOUNT_MARGIN = '1000000px 0px 50% 0px';

/**
 * The story has opened in this document. The home page mounts anew when the reader comes Back from
 * a postcard or a link of the story; with the story there from the first render the page is as
 * long as they left it, and the browser finds their place. A fresh document starts closed, as the
 * server's HTML does.
 */
let openedInDocument = false;

/** The CSS property by which a page lets the browser move the reader as content comes in above. */
const SCROLL_ANCHOR = 'overflow-anchor';

/**
 * Turns scroll anchoring off for the whole page, and gives back what turns it on again. Left on,
 * WebKit threw a reader who came by the End key two frames down, in one load of eight with slow
 * pictures (seen on Linux). Nothing that stood on the page before moved by that distance, so
 * keeping single elements from being the anchor, as the footer does, is not enough.
 */
function holdScrollAnchor(): () => void {
  const { style } = document.documentElement;
  style.setProperty(SCROLL_ANCHOR, 'none');
  return () => style.removeProperty(SCROLL_ANCHOR);
}

/**
 * The gate of the home story (plan 5c, rulings P-10, P-12 and P-20): closed on the server and at a
 * document's first render, so the page loads with no story markup, stylesheet, hydration or layout.
 * It starts watching the sentinel (`ref`) only once the window has loaded: without island photos
 * the sentinel sits right under the hero and would open the gate during the load. Then it opens
 * once the sentinel comes within STORY_MOUNT_MARGIN of the viewport, or at once where the browser
 * has no IntersectionObserver, and stays open until the document goes. The first scroll calls
 * `preload`, so the view's chunk is in the cache by the time the gate opens. From the opening until
 * the story has been laid out (the view calls `shown`) the browser may not move the reader.
 */
export function useStoryGate(preload: () => Promise<unknown>): {
  ref: RefCallback<HTMLElement>;
  open: boolean;
  shown: () => void;
} {
  const [open, setOpen] = useState(openedInDocument);
  const releaseAnchor = useRef<(() => void) | undefined>(undefined);

  const ref = useCallback<RefCallback<HTMLElement>>((sentinel) => {
    if (sentinel === null || openedInDocument) return;
    let observer: IntersectionObserver | undefined;
    const openGate = () => {
      openedInDocument = true;
      releaseAnchor.current = holdScrollAnchor();
      setOpen(true);
    };
    const watch = () => {
      if (typeof IntersectionObserver === 'undefined') {
        openGate();
        return;
      }
      const watching = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          watching.disconnect();
          openGate();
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

  // Two frames on: the first is the one that lays the story out.
  const shown = useCallback(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => releaseAnchor.current?.()));
  }, []);

  useEffect(() => () => releaseAnchor.current?.(), []);

  return { ref, open, shown };
}
