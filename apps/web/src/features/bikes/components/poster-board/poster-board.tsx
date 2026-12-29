import type { CSSProperties } from 'react';
import { letterUnits } from '~/lib/format/ring-text';
import { posterRows } from '~/lib/bikes/poster-order';
import type { PosterView } from '../bike-list-page/poster-views';
import { PosterRow } from '../poster-row/poster-row';
import board from './board-tokens.module.css';
import styles from './poster-board.module.css';
import tokens from './poster-tokens.module.css';

/**
 * The page's heading and its posters. On a wide screen the heading stands on the first poster, in
 * that poster's ink, as large as one line allows (`--poster-title-units`); below, above the cards.
 */
export function PosterBoard({ title, posters }: { title: string; posters: PosterView[] }) {
  const [first] = posters;
  return (
    <main
      id="main"
      className={`${tokens.tokens} ${board.tokens} ${styles.main}`}
      style={{ '--poster-title-units': letterUnits(title) } as CSSProperties}
    >
      <div
        className={`${tokens.palette} ${styles.board}`}
        data-palette={first?.palette}
        data-gone={first?.gone ? 'true' : undefined}
        data-marked={first?.mark ? 'true' : undefined}
      >
        <h1 className={styles.title}>{title}</h1>
        {posterRows(posters).map((row, index) => (
          <PosterRow key={row[0]?.slug} posters={row} priority={index === 0} />
        ))}
      </div>
    </main>
  );
}
