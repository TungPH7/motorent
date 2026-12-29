'use client';

import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

/** A press this long is a hold, which then counts on at this pace. */
const HOLD_AFTER_MS = 450;
const REPEAT_EVERY_MS = 120;

/**
 * A button's handlers: a tap or a key steps once, a held pointer goes on stepping until it is let
 * go or leaves the button. `step` must work from the newest value itself (a functional update).
 */
export function useHoldRepeat(step: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The hold has stepped already: the click that ends it must not step once more. */
  const held = useRef(false);

  const stop = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };
  const leave = () => {
    // A finger leaves the button after it has let go too, and its click is still to come.
    if (timer.current === null) return;
    stop();
    held.current = false;
  };

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    },
    [],
  );

  return {
    onPointerDown: ({ button }: PointerEvent) => {
      if (button !== 0) return;
      stop();
      held.current = false;
      const again = () => {
        held.current = true;
        step();
        timer.current = setTimeout(again, REPEAT_EVERY_MS);
      };
      timer.current = setTimeout(again, HOLD_AFTER_MS);
    },
    onPointerUp: stop,
    onPointerLeave: leave,
    onPointerCancel: leave,
    onClick: ({ detail }: MouseEvent) => {
      // A key or a screen reader clicks without a pointer (detail 0): never the end of a hold.
      const endsHold = held.current && detail > 0;
      held.current = false;
      if (!endsHold) step();
    },
  };
}
