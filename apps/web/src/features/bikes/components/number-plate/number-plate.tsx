import type { UnitView } from '~/lib/bikes/unit-view';
import styles from './number-plate.module.css';

/** The plate's box in the drawing, and the longest first line it was measured for. */
const WIDTH = 70;
const HEIGHT = 52;
const SHORT_SERIES = 5;

/** Where a line stands, how large its letters are and how long it runs, as on the real plate. */
const FIRST = { y: 22, size: 20, length: 38, longer: 44 };
const SECOND = { y: 44.5, size: 23, length: 59 };
/** A plate of any other shape, on one line. */
const ONLY = { y: 32, size: 16, length: 59 };

export interface NumberPlateProps extends Pick<UnitView, 'plate' | 'plateLines'> {
  /** On a wide screen the number stands on one line: the thin rows of a long card. */
  strip?: boolean;
}

/**
 * A Vietnamese motorbike's number plate: black on white, on two lines, a bolt in each upper corner.
 * Its letters are stretched to the lengths they have on the real one, which HTML text cannot do. A
 * screen reader reads the number as it is written.
 */
export function NumberPlate({ plate, plateLines, strip = false }: NumberPlateProps) {
  const [first, second] = plateLines ?? [];
  return (
    <span className={styles.plate} data-strip={strip ? '' : undefined}>
      <span className={styles.face} />
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className={styles.lines}
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="8" cy="9" r="1.7" className={styles.bolt} />
        <circle cx={WIDTH - 8} cy="9" r="1.7" className={styles.bolt} />
        {first && second ? (
          <>
            <text
              x={WIDTH / 2}
              y={FIRST.y}
              fontSize={FIRST.size}
              textLength={first.length > SHORT_SERIES ? FIRST.longer : FIRST.length}
              lengthAdjust="spacingAndGlyphs"
            >
              {first}
            </text>
            <text
              x={WIDTH / 2}
              y={SECOND.y}
              fontSize={SECOND.size}
              textLength={SECOND.length}
              lengthAdjust="spacingAndGlyphs"
            >
              {second}
            </text>
          </>
        ) : (
          <text
            x={WIDTH / 2}
            y={ONLY.y}
            fontSize={ONLY.size}
            textLength={ONLY.length}
            lengthAdjust="spacingAndGlyphs"
          >
            {plate}
          </text>
        )}
      </svg>
      <span className={styles.text}>{plate}</span>
    </span>
  );
}
