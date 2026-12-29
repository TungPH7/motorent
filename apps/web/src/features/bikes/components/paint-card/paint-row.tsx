import { ChipMark } from '../chip-mark/chip-mark';
import { paintClass } from '../paint-chip/paint-chip';
import { NumberPlate } from '../number-plate/number-plate';
import type { StageUnit } from '../unit-stage/stage-view';
import styles from './paint-row.module.css';

/**
 * What a row of the paint card shows of a bike: its paint, its colour and year, its plate and
 * today's status. A phone and a wide screen write the name and the status differently; the row's
 * radio says them all to a screen reader, from which these are hidden.
 */
export function PaintRow({ unit, thin }: { unit: StageUnit; thin: boolean }) {
  return (
    <>
      <span
        className={`${paintClass(unit.color)} ${styles.paint}`}
        data-gone={unit.gone ? 'true' : undefined}
        aria-hidden="true"
      />
      <span className={styles.name} aria-hidden="true">
        <span className={styles.title}>{unit.title}</span>
        <b className={styles.color}>{unit.colorName ?? unit.title}</b>{' '}
        {unit.colorName !== null && <span className={styles.year}>{unit.year}</span>}
      </span>
      <span className={styles.plate} aria-hidden="true">
        <NumberPlate plate={unit.plate} plateLines={unit.plateLines} strip={thin} />
      </span>
      <span className={styles.status} data-gone={unit.gone ? 'true' : undefined} aria-hidden="true">
        {unit.mark && (
          <span className={styles.mark} data-mark={unit.mark.kind}>
            <ChipMark mark={unit.mark} />
          </span>
        )}
        <span className={styles.words}>{unit.status}</span>
        <span className={styles.shortWords}>{unit.shortStatus}</span>
      </span>
    </>
  );
}
