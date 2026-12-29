import { Link } from '~/i18n/navigation';
import type { UnitView } from '~/lib/bikes/unit-view';
import { paintClass } from '../paint-chip/paint-chip';
import styles from './rest-chip.module.css';

export interface RestChipProps {
  /** "+6", and what a screen reader says: "6 more bikes". */
  text: string;
  label: string;
  href: string;
  /** The colours of the bikes it stands for. */
  colors: readonly UnitView['color'][];
  /** The chip's paper and place in the row, from the list it closes. */
  className: string;
}

/**
 * The last chip of a poster with no room for every bike: the paints of the others, one strip each,
 * and the way to the page that has them all.
 */
export function RestChip({ text, label, href, colors, className }: RestChipProps) {
  return (
    <Link href={href} aria-label={label} className={className}>
      <span className={styles.strips} aria-hidden="true">
        {[...new Set(colors)].map((color) => (
          <span key={color} className={`${paintClass(color)} ${styles.strip}`} />
        ))}
      </span>
      <span className={styles.count}>{text}</span>
    </Link>
  );
}
