import type { PosterMark } from '~/lib/bikes/poster-mark';
import { fittedSize } from '~/lib/format/text-fit';
import styles from './chip-mark.module.css';

/** The lines of the leaf, in its box of 40 × 46: a day of two digits is set smaller. */
const DAY = { size: 19, units: 1.8 };
const MONTH = { size: 9.5, units: 7 };

/**
 * What hangs on the paint chip of a bike that is away: a leaf of the tear-off calendar with the day
 * it is back, or the workshop's sign. The wall calendar and the sign of the posters, small. The
 * chip's own label says the same, so a screen reader passes these by.
 */
export function ChipMark({ mark }: { mark: PosterMark }) {
  if (mark.kind === 'sign') {
    return (
      <svg viewBox="0 0 46 38" className={styles.sign} aria-hidden="true" focusable="false">
        <path d="M8 15L23 3l15 12" className={styles.string} strokeWidth="1.6" />
        <circle cx="23" cy="3" r="2.6" className={styles.nail} />
        <rect x="3" y="15.5" width="43" height="22" rx="3.5" className={styles.shadow} />
        <rect x="1.5" y="14" width="43" height="22" rx="3.5" className={styles.board} />
        <rect
          x="3.7"
          y="16.2"
          width="38.6"
          height="17.6"
          rx="2"
          className={styles.border}
          strokeWidth="1.2"
        />
        <g transform="translate(19.7 25) rotate(-90) scale(.4)" className={styles.spanner}>
          <path d="M-6-22a13 13 0 1 0 12 0v11h-12z M-4.5 0h9v26h-9z" transform="translate(0 -6)" />
          <path d="M-6 38a13 13 0 1 1 12 0v-11h-12z" transform="translate(0 -4)" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 46" className={styles.leaf} aria-hidden="true" focusable="false">
      <path d="M3 5h36v40H3z" className={styles.shadow} />
      <path d="M1 3h38v38l-6 2-6-2-7 2-7-2-6 2-6-2z" className={styles.paper} />
      <path d="M1 5q0-3 3-3h32q3 0 3 3v8H1z" className={styles.head} />
      <circle cx="20" cy="2.5" r="2.6" className={styles.nail} />
      <text x="20" y="28.5" fontSize={fittedSize(mark.day, DAY)} className={styles.day}>
        {mark.day}
      </text>
      <text x="20" y="38" fontSize={fittedSize(mark.shortMonth, MONTH)} className={styles.month}>
        {mark.shortMonth}
      </text>
    </svg>
  );
}
