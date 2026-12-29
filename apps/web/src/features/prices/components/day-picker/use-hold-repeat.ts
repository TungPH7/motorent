'use client';

import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

/** Whether the pointer is over the button it acts on. */
function isOver({ clientX, clientY, currentTarget }: PointerEvent): boolean {
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
}

/** A press this long is a hold, which then counts on at this pace. */
const HOLD_AFTER_MS = 450;
const REPEAT_EVERY_MS = 120;

/**
 * A button's handlers: a tap or a key steps once, a held pointer goes on stepping until it is let
 * go, leaves the button or the window loses the visitor. `step` must work from the newest value
 * itself (a functional update).
 */
export function useHoldRepeat(step: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /**
   * The hold has stepped already: the click that ends it must not step once more. It stays so when
   * the pointer leaves, as a mouse may come back to let go; the next press starts afresh.
   */
  const held = useRef(false);

  const stop = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => {
    const drop = () => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    };
    // Let go in another window (Alt+Tab during a hold), the button never hears of it.
    window.addEventListener('blur', drop);
    return () => {
      window.removeEventListener('blur', drop);
      drop();
    };
  }, []);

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
    onPointerLeave: stop,
    onPointerCancel: stop,
    // The browser keeps a finger's events on the button it pressed: sliding off never "leaves" it.
    // A move with no button down means the release was lost.
    onPointerMove: (event: PointerEvent) => {
      if (event.buttons === 0 || !isOver(event)) stop();
    },
    onClick: ({ detail }: MouseEvent) => {
      // A key or a screen reader clicks without a pointer (detail 0): never the end of a hold.
      const endsHold = held.current && detail > 0;
      held.current = false;
      if (!endsHold) step();
    },
  };
}
