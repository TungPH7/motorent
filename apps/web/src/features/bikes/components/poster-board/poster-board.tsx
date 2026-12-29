import { posterRows } from '~/lib/bikes/poster-order';
import type { PosterView } from '../bike-list-page/poster-views';
import { PosterRow } from '../poster-row/poster-row';
import styles from './poster-board.module.css';
import tokens from './poster-tokens.module.css';

/**
 * The page's heading and its posters. On a wide screen the heading stands on the first poster, in
 * that poster's ink; below, above the cards.
 */
export function PosterBoard({ title, posters }: { title: string; posters: PosterView[] }) {
  const [first] = posters;
  return (
    <main id="main" className={`${tokens.tokens} ${styles.main}`}>
      <div
        className={`${tokens.palette} ${styles.board}`}
        data-palette={first?.palette}
        data-gone={first?.mark ? 'true' : undefined}
      >
        <h1 className={styles.title}>{title}</h1>
        {posterRows(posters).map((row, index) => (
          <PosterRow key={row[0]?.slug} posters={row} priority={index === 0} />
        ))}
      </div>
    </main>
  );
}
