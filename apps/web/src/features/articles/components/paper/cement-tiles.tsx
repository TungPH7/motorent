import { useId } from 'react';
import styles from './cement-tiles.module.css';

/** A tile and its half, in the drawing's units. */
const TILE = 112;
const HALF = TILE / 2;
/** The rings of the quarter flowers at a tile's corners: their radius in half tiles, and colour. */
const RINGS = [
  { radius: 0.72, className: styles.light },
  { radius: 0.5, className: styles.ground },
  { radius: 0.24, className: styles.flower },
];
const CORNERS = [
  [0, 0],
  [TILE, 0],
  [0, TILE],
  [TILE, TILE],
] as const;
/** The upper of the four petals round the middle; the others are the same, turned. */
const PETAL = 'M56 56C34.72 34.72 34.72 16.8 56 5.6C77.28 16.8 77.28 34.72 56 56Z';
const PETAL_TURNS = [0, 90, 180, 270];
const LEAF_TURNS = [45, 135, 225, 315];
const LEAF_PLACE = 'translate(16.8 16.8) scale(0.7)';

/**
 * Vietnamese cement tiles ("gạch bông"), the floor the paper lies on: one tile, repeated. Its
 * colours are the floor's tokens, so the same drawing serves each floor, by day and at night.
 */
export function CementTiles() {
  const id = useId();
  return (
    <svg className={styles.tiles} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
          <rect width={TILE} height={TILE} className={styles.ground} />
          {CORNERS.flatMap(([x, y]) =>
            RINGS.map(({ radius, className }) => (
              <circle
                key={`${x} ${y} ${radius}`}
                cx={x}
                cy={y}
                r={HALF * radius}
                className={className}
              />
            )),
          )}
          {PETAL_TURNS.map((turn) => (
            <path
              key={turn}
              d={PETAL}
              className={styles.flower}
              transform={`rotate(${turn} ${HALF} ${HALF})`}
            />
          ))}
          {LEAF_TURNS.map((turn) => (
            <path
              key={turn}
              d={PETAL}
              className={styles.light}
              transform={`rotate(${turn} ${HALF} ${HALF}) ${LEAF_PLACE}`}
            />
          ))}
          <path d={`M0 0H${TILE}V${TILE}`} className={styles.joint} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
