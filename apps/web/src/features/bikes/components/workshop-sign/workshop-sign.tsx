import { useFirstView } from '~/lib/browser/use-first-view';
import { fittedSize } from '~/lib/format/text-fit';
import styles from './workshop-sign.module.css';

/** The sign's line, in the drawing's box of 168 × 128. */
const LABEL = { size: 17, units: 15 };

/**
 * The sign the workshop hangs on a bike it is working on: a spanner, and no date, as nobody has
 * promised one. It swings on its nail when it comes into view, then hangs still.
 */
export function WorkshopSign({ label }: { label: string }) {
  const { ref, reveal } = useFirstView<SVGSVGElement>();
  return (
    <svg
      ref={ref}
      viewBox="0 0 168 128"
      role="img"
      aria-label={label}
      className={styles.sign}
      data-reveal={reveal}
    >
      <path d="M24 52L84 8l60 44" className={styles.string} />
      <circle cx="84" cy="8" r="6.5" className={styles.nail} />
      <rect x="8" y="52" width="156" height="72" rx="10" className={styles.shadow} />
      <rect x="4" y="48" width="160" height="72" rx="10" className={styles.board} />
      <rect x="9" y="53" width="150" height="62" rx="6" className={styles.border} />
      <g transform="translate(84 74) rotate(-90) scale(.92)" className={styles.spanner}>
        <path d="M-6-22a13 13 0 1 0 12 0v11h-12z M-4.5 0h9v26h-9z" transform="translate(0 -6)" />
        <path d="M-6 38a13 13 0 1 1 12 0v-11h-12z" transform="translate(0 -4)" />
      </g>
      <text x="84" y="106" fontSize={fittedSize(label, LABEL)} className={styles.label}>
        {label}
      </text>
    </svg>
  );
}
