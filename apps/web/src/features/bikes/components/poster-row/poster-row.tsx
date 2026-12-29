'use client';

import type { PosterView } from '../bike-list-page/poster-views';
import { BikePoster } from '../bike-poster/bike-poster';
import styles from './poster-row.module.css';
import { usePosterRow } from './use-poster-row';

export interface PosterRowProps {
  posters: PosterView[];
  /** The page's first row: its first photo is the page's LCP. */
  priority: boolean;
}

/**
 * Up to three posters. On a wide screen they stand side by side, one open and the others narrow: a
 * click on a narrow one opens it. On a smaller screen the row is not there: its posters are cards.
 */
export function PosterRow({ posters, priority }: PosterRowProps) {
  const { open, moved, openPoster, rowRef } = usePosterRow();
  return (
    <div
      ref={rowRef}
      className={styles.row}
      data-count={posters.length}
      data-moved={moved ? 'true' : undefined}
    >
      {posters.map((poster, index) => (
        <BikePoster
          key={poster.slug}
          poster={poster}
          open={index === open}
          priority={priority && index === 0}
          onOpen={() => openPoster(index)}
        />
      ))}
    </div>
  );
}
