import { BURSTS, burstRays, FIREWORKS_VIEW_BOX } from '~/lib/theme-decor/shapes';
import styles from './theme-decor.module.css';

/** Fireworks: three bursts opening in turn, in the corner of a night sky. */
export function FireworksDecor() {
  return (
    <svg
      className={`${styles.art} ${styles.fireworks}`}
      viewBox={FIREWORKS_VIEW_BOX}
      focusable="false"
    >
      {BURSTS.map((burst) => (
        <g
          key={`${burst.centre.x}-${burst.centre.y}`}
          className={`${styles.burst} ${styles[burst.tone]}`}
        >
          {burstRays(burst).map((ray) => (
            <g key={`${ray.to.x}-${ray.to.y}`}>
              <line
                x1={ray.from.x}
                y1={ray.from.y}
                x2={ray.to.x}
                y2={ray.to.y}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx={ray.spark.x} cy={ray.spark.y} r="1.4" fill="currentColor" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
