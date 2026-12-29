import hidden from '~/components/visually-hidden/visually-hidden.module.css';
import styles from './price-board.module.css';

const SPACE = ' ';

export interface BoardTilesProps {
  /** What the tiles spell. */
  text: string;
  /** What a screen reader says instead. */
  spoken: string;
  /** Letters, not figures: the font has no narrow ones, so they are squeezed. */
  word?: boolean;
}

/** A text on clear plastic tiles, one letter each, as on a reader board. */
export function BoardTiles({ text, spoken, word = false }: BoardTilesProps) {
  return (
    <>
      <span className={hidden.hidden}>{spoken}</span>
      <span className={styles.tiles} data-tiles="" data-word={word || undefined} aria-hidden="true">
        {[...text].map((letter, index) => (
          // The place of a tile is what it is.
          <span key={index} data-space={letter === SPACE || undefined}>
            {letter}
          </span>
        ))}
      </span>
    </>
  );
}
