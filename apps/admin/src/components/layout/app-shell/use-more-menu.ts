import { useEffect, useId, useRef, useState } from 'react';

/**
 * The "more" list of the phone bar: opens from its button, and closes when a screen is picked, on
 * Escape (focus back on the button) or on a tap anywhere else.
 */
export function useMoreMenu() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && areaRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return {
    open,
    menuId,
    buttonRef,
    areaRef,
    toggle: () => setOpen((value) => !value),
    close: () => setOpen(false),
  };
}
