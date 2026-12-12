import type { ReactNode } from 'react';
import styles from './dialog.module.css';
import { useDialog } from './use-dialog';

export interface DialogProps {
  open: boolean;
  /** Escape, or the dialog's own buttons: the parent sets `open` to false. */
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** A modal question over the page, on the browser's own <dialog>. */
export function Dialog({ open, onClose, title, children }: DialogProps) {
  const { ref, titleId } = useDialog(open);
  return (
    <dialog ref={ref} aria-labelledby={titleId} className={styles.dialog} onClose={onClose}>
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
