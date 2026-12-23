import { SNOW_COLUMNS } from '~/lib/theme-decor/shapes';
import styles from './theme-decor.module.css';

/** Christmas and New Year: snow falling behind the text. */
export function ChristmasDecor() {
  return (
    <svg className={styles.fall} focusable="false">
      {SNOW_COLUMNS.map((column) => (
        <circle
          key={column}
          className={`${styles.particle} ${styles.flake}`}
          cx={`${column}%`}
          cy="0"
          r="3"
        />
      ))}
    </svg>
  );
}
