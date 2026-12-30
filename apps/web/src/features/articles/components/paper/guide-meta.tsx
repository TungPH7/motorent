import { Link } from '~/i18n/navigation';
import type { GuideCard, TopicLink } from './guide-card';
import { Steady } from './steady';
import tokens from './paper-tokens.module.css';
import styles from './paper-type.module.css';

const SEPARATOR = ' · ';

export interface GuideMetaProps {
  guide: Pick<GuideCard, 'date' | 'dateTime'>;
  /** Where the page is not about one topic: the guide's own, when it has one. */
  topic?: TopicLink | null;
  minutes?: string | null;
}

/**
 * The small line under a guide: "Road trips · 28 December 2026 · 3 min read". It breaks between its
 * parts, and each holds its own room: the same part starts a line in every face.
 */
export function GuideMeta({ guide, topic = null, minutes = null }: GuideMetaProps) {
  return (
    <p className={`${styles.meta} ${styles.parts}`}>
      {topic && (
        <span className={styles.part}>
          <Link
            href={topic.href}
            className={`${tokens.palette} ${styles.link} ${styles.tag} ${styles.hit}`}
            data-topic={topic.topic}
          >
            <Steady words={topic.name} />
          </Link>
          <Steady words={SEPARATOR} />
        </span>
      )}
      <span className={styles.part}>
        <time dateTime={guide.dateTime}>
          <Steady words={guide.date} />
        </time>
        {minutes !== null && <Steady words={SEPARATOR} />}
      </span>
      {minutes !== null && <Steady words={minutes} />}
    </p>
  );
}
