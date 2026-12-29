import { PAINT_CLASS } from '~/lib/bikes/paint';
import paint from '~/lib/bikes/paint-tokens.module.css';
import type { UnitView } from '~/lib/bikes/unit-view';
import { ChipMark } from '../chip-mark/chip-mark';
import styles from './paint-chip.module.css';

/** The class that sets `--paint-color` and its lighter side for a bike's colour. */
export const paintClass = (color: UnitView['color']): string =>
  color === null ? '' : (paint[PAINT_CLASS[color]] ?? '');

export interface PaintChipProps {
  unit: Pick<UnitView, 'color' | 'year' | 'gone' | 'mark'>;
}

/**
 * The face of one chip of a paint maker's card: the bike's own paint, with the year printed under
 * it. The paint of a bike that is away is duller, under the day it is back or the workshop's sign.
 */
export function PaintChip({ unit }: PaintChipProps) {
  return (
    <>
      <span
        className={`${paintClass(unit.color)} ${styles.paint}`}
        data-gone={unit.gone ? 'true' : undefined}
        aria-hidden="true"
      />
      <span className={styles.year} aria-hidden="true">
        {unit.year}
      </span>
      {unit.mark && <ChipMark mark={unit.mark} />}
    </>
  );
}
