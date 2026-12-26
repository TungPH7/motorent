import type { ReactNode } from 'react';
import styles from './dialog.module.css';
import { useDialog } from './use-dialog';

export interface DialogProps {
  open: boolean;
  /** Escape, or the dialog's own buttons: the parent sets `open` to false. */
  onClose: () => void;
  title: string;
  /** False keeps Escape from closing it: only the dialog's own buttons do. Default true. */
  dismissible?: boolean;
  /** Room for a large picture (a photo preview) instead of the width of a form. */
  wide?: boolean;
  children: ReactNode;
}

/** A modal question over the page, on the browser's own <dialog>. */
export function Dialog({
  open,
  onClose,
  title,
  dismissible = true,
  wide = false,
  children,
}: DialogProps) {
  const { ref, titleId, onCancel } = useDialog(open, dismissible);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={wide ? `${styles.dialog} ${styles.wide}` : styles.dialog}
      onCancel={onCancel}
      onClose={onClose}
    >
      {open && (
        <>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {children}
        </>
      )}
    </dialog>
  );
}
