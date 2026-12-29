import type { ArticleList } from '@motorent/contracts/article-body';
import type { CSSProperties } from 'react';
import type { BodyPen } from '../article-body/article-body';
import styles from './road-list.module.css';
import { roadStop } from './use-road-list';

/**
 * A numbered list as a road: a milestone with its number at each item, the road from one to the
 * next. The numbers are drawn by the stylesheet, from the one the list starts with.
 */
export function RoadList({ list, pen }: { list: ArticleList; pen: BodyPen }) {
  const start = list.attrs?.start ?? 1;
  return (
    <ol
      role="list"
      start={start}
      className={styles.road}
      style={{ '--road-start': start } as CSSProperties}
    >
      {list.content.map((item, index) => {
        const { name, words, more } = roadStop(item);
        return (
          <li key={index} className={styles.stop}>
            {(name !== null || words.length > 0) && (
              <p>
                {name && <strong className={styles.name}>{pen.inline(name)}</strong>}
                {name && words.length > 0 && ' '}
                {pen.inline(words)}
              </p>
            )}
            {pen.blocks(more)}
          </li>
        );
      })}
    </ol>
  );
}
