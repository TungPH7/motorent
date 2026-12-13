'use client';

import { useEffect, useRef } from 'react';

/** Keeps the native <dialog> modal and open while `open` is true; Esc or the button closes it. */
export function useWechatDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}
