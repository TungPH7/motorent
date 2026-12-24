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
      {BURSTS.map((burst) => {
        const rays = burstRays(burst);
        return (
          <g
            key={`${burst.centre.x}-${burst.centre.y}`}
            className={`${styles.burst} ${styles[burst.tone]}`}
          >
            <path
              className={styles.rays}
              d={rays.map((ray) => `M${ray.from.x} ${ray.from.y}L${ray.to.x} ${ray.to.y}`).join('')}
            />
            <path
              className={styles.sparks}
              d={rays.map((ray) => `M${ray.spark.x} ${ray.spark.y}h0`).join('')}
            />
          </g>
        );
      })}
    </svg>
  );
}
