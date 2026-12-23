import { useEffect, useId, useRef, type SyntheticEvent } from 'react';

/** Opens the native dialog as a modal (focus kept inside, Escape closes) while `open` is true. */
export function useDialog(open: boolean, dismissible = true) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  // Escape fires `cancel` before the dialog closes; preventing it keeps the dialog open.
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (!dismissible) event.preventDefault();
  };
  return { ref, titleId, onCancel };
}
