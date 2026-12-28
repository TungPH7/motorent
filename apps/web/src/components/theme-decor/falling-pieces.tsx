import styles from './theme-decor.module.css';

interface FallingPiecesProps {
  /** Where each piece falls, in percent of the hero's width. */
  columns: readonly number[];
  /** The piece's look: `petal` or `flake`. */
  piece: 'petal' | 'flake';
}

/**
 * Pieces falling behind the text. They are boxes, not shapes in an svg: an animated shape makes its
 * svg lay out again in every frame the page draws, also in the frames React runs in.
 */
export function FallingPieces({ columns, piece }: FallingPiecesProps) {
  return (
    <div className={styles.fall}>
      {columns.map((column) => (
        <span
          key={column}
          className={`${styles.particle} ${styles[piece]}`}
          style={{ left: `${column}%` }}
        />
      ))}
    </div>
  );
}
