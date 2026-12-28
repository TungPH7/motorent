import { BURSTS, burstRays, FIREWORKS_VIEW_BOX, originIn } from '~/lib/theme-decor/shapes';
import styles from './theme-decor.module.css';

/** Fireworks: three bursts opening in turn, in the corner of a night sky. */
export function FireworksDecor() {
  return (
    <div className={`${styles.art} ${styles.fireworks} ${styles.stack}`}>
      {BURSTS.map((burst) => {
        const rays = burstRays(burst);
        return (
          <svg
            key={`${burst.centre.x}-${burst.centre.y}`}
            className={`${styles.burst} ${styles[burst.tone]}`}
            style={{ transformOrigin: originIn(FIREWORKS_VIEW_BOX, burst.centre) }}
            viewBox={FIREWORKS_VIEW_BOX}
            focusable="false"
          >
            <path
              className={styles.rays}
              strokeWidth="2"
              d={rays.map((ray) => `M${ray.from.x} ${ray.from.y}L${ray.to.x} ${ray.to.y}`).join('')}
            />
            <path
              className={styles.sparks}
              strokeWidth="2.8"
              d={rays.map((ray) => `M${ray.spark.x} ${ray.spark.y}h0`).join('')}
            />
          </svg>
        );
      })}
    </div>
  );
}
