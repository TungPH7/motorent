import type { StageFold, StageUnit } from '../unit-stage/stage-view';
import { paintClass } from '../paint-chip/paint-chip';
import { FULL_ROWS } from './full-rows';
import styles from './paint-card.module.css';
import { PaintRow } from './paint-row';
import { usePaintCard } from './use-paint-card';

export interface PaintCardProps {
  /** "Pick your Evo". */
  title: string;
  /** "3 of 4 free today". */
  count: string;
  units: readonly StageUnit[];
  /** The place of the bike in the poster. */
  current: number;
  /** For the rows after the fifth, which a phone keeps folded; null when there are none. */
  fold: StageFold | null;
  onChoose: (key: string) => void;
  /** The pointer or the keyboard is on a row: its photo may be wanted next. */
  onNear: (key: string) => void;
}

/**
 * The model's real bikes on a paint maker's card, one radio a row: the chosen one is pulled out of
 * the card. With more than five, the rows of a wide screen are thin, and a phone shows five and a
 * button that opens the rest in place, their paints showing at its edge.
 */
export function PaintCard({
  title,
  count,
  units,
  current,
  fold,
  onChoose,
  onNear,
}: PaintCardProps) {
  const chosen = units[current]?.key ?? null;
  const { groupRef, name, titleId, open, unfold } = usePaintCard(current, chosen, onChoose);
  const isFolded = fold !== null && !open;
  return (
    <fieldset
      ref={groupRef}
      aria-labelledby={titleId}
      className={styles.card}
      data-many={fold === null ? undefined : ''}
      data-folded={isFolded ? '' : undefined}
    >
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <p className={styles.count}>{count}</p>
      </div>
      {units.map((unit, place) => (
        <label
          key={unit.key}
          className={styles.row}
          data-chosen={unit.key === chosen ? 'true' : undefined}
          data-rest={place >= FULL_ROWS ? '' : undefined}
          onPointerEnter={() => onNear(unit.key)}
        >
          <input
            type="radio"
            name={name}
            value={unit.key}
            aria-label={unit.label}
            // Firefox brings a choice back by its place on a reload; the address has the bike.
            autoComplete="off"
            className={styles.input}
            checked={unit.key === chosen}
            onChange={() => onChoose(unit.key)}
            onFocus={() => onNear(unit.key)}
          />
          <PaintRow unit={unit} thin={fold !== null} />
        </label>
      ))}
      {isFolded && (
        <button type="button" className={styles.fold} aria-expanded="false" onClick={unfold}>
          <span className={styles.strips} aria-hidden="true">
            {units.slice(FULL_ROWS).map(({ key, color }) => (
              <span key={key} className={`${paintClass(color)} ${styles.strip}`} />
            ))}
          </span>
          <span className={styles.foldWords}>
            <b className={styles.more}>{fold.text}</b>{' '}
            <span className={styles.free} data-none={fold.anyFree ? undefined : ''}>
              {fold.status}
            </span>
          </span>
          <svg viewBox="0 0 24 24" className={styles.chevron} aria-hidden="true" focusable="false">
            <path d="M5 9l7 7 7-7" />
          </svg>
        </button>
      )}
    </fieldset>
  );
}
