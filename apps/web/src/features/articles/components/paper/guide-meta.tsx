import { Link } from '~/i18n/navigation';
import type { GuideCard, TopicLink } from './guide-card';
import tokens from './paper-tokens.module.css';
import styles from './paper-type.module.css';

const SEPARATOR = ' · ';

export interface GuideMetaProps {
  guide: Pick<GuideCard, 'date' | 'dateTime'>;
  /** Where the page is not about one topic: the guide's own, when it has one. */
  topic?: TopicLink | null;
  minutes?: string | null;
}

/** The small line under a guide: "Road trips · 28 December 2026 · 3 min read". */
export function GuideMeta({ guide, topic = null, minutes = null }: GuideMetaProps) {
  return (
    <p className={styles.meta}>
      {topic && (
        <>
          <Link
            href={topic.href}
            className={`${tokens.palette} ${styles.link} ${styles.tag} ${styles.hit}`}
            data-topic={topic.topic}
          >
            {topic.name}
          </Link>
          {SEPARATOR}
        </>
      )}
      <time dateTime={guide.dateTime}>{guide.date}</time>
      {minutes !== null && `${SEPARATOR}${minutes}`}
    </p>
  );
}
