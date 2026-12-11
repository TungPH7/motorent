import type { ReactNode } from 'react';
import { ToastContext } from './toast-context';
import styles from './toast.module.css';
import { useToastQueue } from './use-toast-queue';

/** Holds the toast queue; info toasts sit in a polite live region, errors are alerts. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { items, api } = useToastQueue();
  return (
    <ToastContext value={api}>
      {children}
      <div className={styles.region}>
        <div role="status" className={styles.stack}>
          {items
            .filter((item) => item.tone === 'info')
            .map((item) => (
              <p key={item.id} className={styles.toast}>
                {item.message}
              </p>
            ))}
        </div>
        {items
          .filter((item) => item.tone === 'error')
          .map((item) => (
            <p key={item.id} role="alert" className={[styles.toast, styles.error].join(' ')}>
              {item.message}
            </p>
          ))}
      </div>
    </ToastContext>
  );
}
