'use client';

import { useEffect, useState } from 'react';

/** A smaller move is a shaking hand, not a scroll (§6.6.4). */
export const HIDE_THRESHOLD_PX = 8;
/** This close to the top the buttons always show. */
export const TOP_ZONE_PX = 40;

/**
 * True while the guest scrolls down, false once they scroll up or reach the top. One passive
 * listener; the position is read at most once per frame.
 */
export function useHideOnScroll(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    let frame = 0;
    const onFrame = () => {
      ticking = false;
      const y = window.scrollY;
      if (y < TOP_ZONE_PX) {
        setHidden(false);
        lastY = y;
      } else if (Math.abs(y - lastY) >= HIDE_THRESHOLD_PX) {
        setHidden(y > lastY);
        lastY = y;
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      frame = requestAnimationFrame(onFrame);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (ticking) cancelAnimationFrame(frame);
    };
  }, []);
  return hidden;
}
