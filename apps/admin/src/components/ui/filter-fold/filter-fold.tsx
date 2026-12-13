import type { ReactNode } from 'react';
import { useWideScreen } from '~/lib/layout/use-wide-screen';
import styles from './filter-fold.module.css';

/**
 * A page's filters, folded on a phone so the list shows on the first screen; always open on a wide
 * screen. `label` names it and says how many filters are on.
 */
export function FilterFold({ label, children }: { label: string; children: ReactNode }) {
  const wide = useWideScreen();
  return (
    <details className={styles.fold} open={wide || undefined}>
      <summary className={styles.summary}>{label}</summary>
      <div className={styles.body}>{children}</div>
    </details>
  );
}
