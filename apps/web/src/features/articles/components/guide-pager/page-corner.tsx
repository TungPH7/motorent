import { useId } from 'react';
import styles from './page-corner.module.css';

/** The corner of the sheet, turned up: under it, the page that follows. */
export function PageCorner() {
  const id = useId();
  return (
    <svg className={styles.corner} viewBox="0 0 112 112" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={styles.near} />
          <stop offset=".36" className={styles.bend} />
          <stop offset=".5" className={styles.fold} />
        </linearGradient>
      </defs>
      <path d="M112 0V112H0Z" className={styles.next} />
      <path d="M112 0V112H0Z" className={styles.shade} />
      <path d="M112 0C84 6 40 10 22 22C10 40 6 84 0 112Z" fill={`url(#${id})`} />
      <path d="M112 0L0 112" className={styles.crease} />
    </svg>
  );
}
