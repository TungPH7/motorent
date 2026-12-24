import {
  MAI_FLOWERS,
  MAI_PETAL_CENTRES,
  MAI_VIEW_BOX,
  PETAL_COLUMNS,
} from '~/lib/theme-decor/shapes';
import styles from './theme-decor.module.css';

/** Tet: a mai branch in the corner, and mai petals falling behind the text. */
export function TetDecor() {
  return (
    <>
      <svg className={`${styles.art} ${styles.mai}`} viewBox={MAI_VIEW_BOX} focusable="false">
        <path
          className={styles.branch}
          d="M132 6C110 12 92 22 76 36 64 47 54 52 40 56"
          strokeWidth="3"
        />
        <path
          className={styles.branch}
          d="M98 20c-2 12 1 22 8 32M70 41c4 8 4 16 0 24"
          strokeWidth="2"
        />
        {MAI_FLOWERS.map((flower) => (
          <g
            key={`${flower.x}-${flower.y}`}
            transform={`translate(${flower.x} ${flower.y}) scale(${flower.scale})`}
          >
            {MAI_PETAL_CENTRES.map((petal) => (
              <circle
                key={`${petal.x}-${petal.y}`}
                className={styles.maiPetal}
                cx={petal.x}
                cy={petal.y}
                r="3.9"
              />
            ))}
            <circle className={styles.maiCore} r="1.9" />
          </g>
        ))}
      </svg>
      <svg className={styles.fall} focusable="false">
        {/* rx and ry are the fallback for Safari before 17.4, where the CSS tokens do not apply. */}
        {PETAL_COLUMNS.map((column) => (
          <ellipse
            key={column}
            className={`${styles.particle} ${styles.petal}`}
            cx={`${column}%`}
            cy="0"
            rx="4"
            ry="2.5"
          />
        ))}
      </svg>
    </>
  );
}
