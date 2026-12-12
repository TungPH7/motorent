import { useEffect, useId, useRef } from 'react';

/** Opens the native dialog as a modal (focus kept inside, Escape closes) while `open` is true. */
export function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return { ref, titleId };
}
