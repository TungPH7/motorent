import { Link } from '~/i18n/navigation';
import type { TopicLink } from '../paper/guide-card';
import paper from '../paper/paper-tokens.module.css';
import styles from './topic-bar.module.css';

export interface TopicBarProps {
  label: string;
  /** The topics that have guides, with how many; none of them, no bar. */
  topics: readonly (TopicLink & { count: number })[];
}

/** The paper's sections: a bar in each topic's colour. A phone slides it sideways. */
export function TopicBar({ label, topics }: TopicBarProps) {
  if (topics.length === 0) return null;
  return (
    <nav aria-label={label} className={styles.bar}>
      {topics.map(({ topic, name, href, count }) => (
        <Link
          key={topic}
          href={href}
          className={`${paper.palette} ${styles.topic}`}
          data-topic={topic}
        >
          <span>{name}</span> <span className={styles.count}>{count}</span>
        </Link>
      ))}
    </nav>
  );
}
