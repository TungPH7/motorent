'use client';

import styles from './theme-toggle.module.css';
import { useThemeToggle } from './use-theme-toggle';

/**
 * The light or dark switch, a row of the language menu: the moon (to dark) or the sun (to light),
 * which CSS picks from the first frame, with the words beside it.
 */
export function ThemeToggle() {
  const { label, toggle } = useThemeToggle();
  return (
    <button type="button" className={styles.toggle} onClick={toggle}>
      <svg className={styles.moon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg className={styles.sun} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" />
      </svg>
      {label}
    </button>
  );
}
