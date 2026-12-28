import { LANTERN_HOOK, MOON_VIEW_BOX, originIn } from '~/lib/theme-decor/shapes';
import styles from './theme-decor.module.css';

/** Mid-Autumn: the full moon, and a star lantern swinging beside it. */
export function MidAutumnDecor() {
  return (
    <div className={`${styles.art} ${styles.moon} ${styles.stack}`}>
      <svg viewBox={MOON_VIEW_BOX} focusable="false">
        <circle className={styles.moonDisc} cx="84" cy="26" r="19" />
        <circle className={styles.moonCrater} cx="78" cy="21" r="3" />
        <circle className={styles.moonCrater} cx="90" cy="32" r="2.2" />
      </svg>
      <svg
        className={styles.swing}
        style={{ transformOrigin: originIn(MOON_VIEW_BOX, LANTERN_HOOK) }}
        viewBox={MOON_VIEW_BOX}
        focusable="false"
      >
        <line className={styles.lanternString} x1="62" y1="0" x2="62" y2="34" strokeWidth="1" />
        <path
          className={styles.lanternStar}
          d="M62 34l4.7 9.6 10.6 1.5-7.7 7.5 1.8 10.5L62 58.2l-9.4 4.9 1.8-10.5-7.7-7.5 10.6-1.5z"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path className={styles.lanternTrim} d="M62 63v14" strokeWidth="1.6" />
        <path className={styles.lanternTassel} d="M59 77h6l-1 8h-4z" />
      </svg>
    </div>
  );
}
