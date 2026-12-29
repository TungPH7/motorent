import type { MoreChip, PosterUnit } from '../bike-list-page/poster-views';
import { PaintChip } from '../paint-chip/paint-chip';
import { RestChip } from '../rest-chip/rest-chip';
import styles from './paint-chips.module.css';
import { usePaintChips } from './use-paint-chips';

export interface PaintChipsProps {
  /** The group's name for a screen reader: "The VinFast Evo bikes in our shop". */
  label: string;
  units: readonly PosterUnit[];
  /** The place of the bike the poster starts with, and of the one it shows now. */
  first: number;
  current: number;
  /** The key of the bike whose chip is marked; null while the guest has chosen none. */
  chosen: string | null;
  /** The chip for the bikes without one of their own, on an open poster and on a narrow one. */
  more: { wide: MoreChip | null; narrow: MoreChip | null };
  /** The model's page, where all its bikes are. */
  href: string;
  onChoose: (key: string) => void;
  /** The pointer or the keyboard is on a chip: its photo may be wanted next. */
  onNear: (key: string) => void;
}

/**
 * The model's real bikes as chips of a paint card, one radio each: the arrow keys and a tap choose
 * the bike in the poster. A model's only bike has a chip that says its paint and year, with nothing
 * to choose.
 */
export function PaintChips({
  label,
  units,
  first,
  current,
  chosen,
  more,
  href,
  onChoose,
  onNear,
}: PaintChipsProps) {
  const { groupRef, name, shown } = usePaintChips(units.length, first, current, chosen, onChoose);
  const [only] = units;
  if (units.length === 1 && only) {
    return (
      <div className={styles.group}>
        <div className={styles.chip} role="img" aria-label={only.label}>
          <PaintChip unit={only} />
        </div>
      </div>
    );
  }

  const hasPlace = new Set(shown.map(({ place }) => place));
  const inNarrow = new Set(shown.flatMap(({ place, wideOnly }) => (wideOnly ? [] : [place])));
  return (
    <fieldset ref={groupRef} className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      {shown.map(({ place, wideOnly }) => {
        const unit = units[place];
        if (!unit) return null;
        return (
          <label
            key={unit.key}
            className={styles.chip}
            data-chosen={unit.key === chosen ? 'true' : undefined}
            data-wide-only={wideOnly ? 'true' : undefined}
            onPointerEnter={() => onNear(unit.key)}
          >
            <input
              type="radio"
              name={name}
              value={unit.key}
              aria-label={unit.label}
              className={styles.input}
              checked={unit.key === chosen}
              onChange={() => onChoose(unit.key)}
              onFocus={() => onNear(unit.key)}
            />
            <PaintChip unit={unit} />
          </label>
        );
      })}
      {more.wide && (
        <RestChip
          {...more.wide}
          href={href}
          colors={units.filter((_, place) => !hasPlace.has(place)).map(({ color }) => color)}
          className={`${styles.chip} ${styles.wideOnly}`}
        />
      )}
      {more.narrow && (
        <RestChip
          {...more.narrow}
          href={href}
          colors={units.filter((_, place) => !inNarrow.has(place)).map(({ color }) => color)}
          className={`${styles.chip} ${styles.narrowOnly}`}
        />
      )}
    </fieldset>
  );
}
