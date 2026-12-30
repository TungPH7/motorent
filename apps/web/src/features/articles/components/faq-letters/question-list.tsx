import { Steady } from '../paper/steady';
import styles from './question-list.module.css';
import type { FaqLinks } from './use-faq-page';

/** Every question under the name of its group, or in a long FAQ the groups alone. */
export function QuestionList({ label, parts }: { label: string; parts: readonly FaqLinks[] }) {
  if (parts.length === 0) return null;
  const isPlain = parts.length === 1;
  return (
    <nav aria-label={label} className={styles.list} data-plain={isPlain || undefined}>
      {parts.map(({ title, links }) => (
        <div key={links[0]?.id} className={styles.part}>
          {title && (
            <p id={`list-${title.id}`} className={styles.title}>
              {title.text}
            </p>
          )}
          <ul
            role="list"
            className={styles.links}
            aria-labelledby={title ? `list-${title.id}` : undefined}
          >
            {links.map(({ id, text, isGroup }) => (
              <li key={id}>
                <a href={`#${id}`} className={`${styles.link} ${isGroup ? styles.group : ''}`}>
                  <Steady words={text} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
