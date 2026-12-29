import { useFirstView } from '~/lib/browser/use-first-view';
import { fittedSize } from '~/lib/format/text-fit';
import styles from './wall-calendar.module.css';

/** The lines of the leaf, in the drawing's box of 136 × 170. */
const TITLE = { size: 20, units: 10.2 };
const DAY_SIZE = 84;
const MONTH = { size: 18, units: 11 };

export interface WallCalendarProps {
  /** "Back on 3 January", for a screen reader. */
  label: string;
  title: string;
  day: string;
  month: string;
}

/**
 * The tear-off calendar that hangs in every Vietnamese home, open at the day the bike is back. It
 * swings on its nail when it comes into view, then hangs still.
 */
export function WallCalendar({ label, title, day, month }: WallCalendarProps) {
  const { ref, reveal } = useFirstView<SVGSVGElement>();
  return (
    <svg
      ref={ref}
      viewBox="0 0 136 170"
      role="img"
      aria-label={label}
      className={styles.calendar}
      data-reveal={reveal}
    >
      <path d="M12 26h116v136q-58 7-116 0z" className={styles.shadow} transform="translate(4 6)" />
      <path d="M9 30h118v129q-59 5-118 0z" className={styles.lastLeaf} />
      <path d="M8 28h120v127q-60 5-120 0z" className={styles.nextLeaf} />
      <path
        d="M7 26h122v124l-9 3-11-3-12 4-13-3-12 3-13-3-12 3-13-3-12 3-13-3-9 2z"
        className={styles.leaf}
      />
      <path d="M7 18q0-6 6-6h110q6 0 6 6v32H7z" className={styles.head} />
      <path d="M7 44h122v6H7z" className={styles.binding} />
      <circle cx="68" cy="9" r="6.5" className={styles.nail} />
      <circle cx="66" cy="7" r="2" className={styles.glint} />
      <text x="68" y="36" fontSize={fittedSize(title, TITLE)} className={styles.title}>
        {title}
      </text>
      <text x="68" y="121" fontSize={DAY_SIZE} className={styles.day}>
        {day}
      </text>
      <text x="68" y="142" fontSize={fittedSize(month, MONTH)} className={styles.month}>
        {month}
      </text>
    </svg>
  );
}
