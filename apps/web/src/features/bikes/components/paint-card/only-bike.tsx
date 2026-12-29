import { NumberPlate } from '../number-plate/number-plate';
import { paintClass } from '../paint-chip/paint-chip';
import type { StageUnit } from '../unit-stage/stage-view';
import styles from './only-bike.module.css';

/** The model's only bike: one large paint from the card, with nothing to pick. */
export function OnlyBike({ unit }: { unit: StageUnit }) {
  return (
    <div className={styles.card} data-only-bike="">
      <span
        className={`${paintClass(unit.color)} ${styles.paint}`}
        data-gone={unit.gone ? 'true' : undefined}
        aria-hidden="true"
      />
      <div className={styles.words}>
        <div>
          <p className={styles.title}>{unit.title}</p>
          <p className={styles.status} data-gone={unit.gone ? 'true' : undefined}>
            {unit.status}
          </p>
        </div>
        <NumberPlate plate={unit.plate} plateLines={unit.plateLines} />
      </div>
    </div>
  );
}
