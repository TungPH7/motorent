import type { ReactNode } from 'react';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import type { LeadPhoto } from '~/lib/articles/guide-lead';
import { Headline } from '../paper/headline';
import { PaperPhoto } from '../paper/paper-photo';
import print from '../paper/paper-type.module.css';
import { Steady } from '../paper/steady';
import styles from './guide-head.module.css';
import { titleFit } from './title-fit';
import type { GuideHeadView } from './use-guide-page';

/** The cover runs from edge to edge of the sheet. */
const COVER_SIZES = '(min-width: 90rem) 81rem, 100vw';

/**
 * The top of a guide: its headline, what it is about, who wrote it and when, then its cover. Without
 * a cover the same words stand on a block of the topic's colour (`data-plain`).
 */
export function GuideHead({ head, cover }: { head: GuideHeadView; cover: LeadPhoto | null }) {
  const { title, description, byline, writer, hasAboutPage, updated, minutes } = head;
  const author = (name: ReactNode) =>
    hasAboutPage ? (
      <Link href={ROUTES.about} className={`${print.hit} ${styles.author}`}>
        {name}
      </Link>
    ) : (
      <strong className={styles.author}>{name}</strong>
    );
  return (
    <>
      <div className={styles.head} data-plain={cover === null ? 'true' : undefined}>
        <Headline
          as="h1"
          title={title}
          fit={titleFit(title, cover !== null)}
          className={styles.title}
        />
        <div className={styles.words}>
          {description !== '' && (
            <p className={styles.description}>
              <Steady words={description} />
            </p>
          )}
          <p className={`${print.meta} ${styles.byline}`}>
            <span className={styles.writer}>
              <Steady words={writer}>{byline(author)}</Steady>
            </span>
            <Steady words={minutes === null ? updated.text : `${updated.text} · ${minutes}`}>
              <time dateTime={updated.dateTime}>{updated.text}</time>
              {minutes !== null && ` · ${minutes}`}
            </Steady>
          </p>
        </div>
      </div>
      {cover && (
        <figure className={styles.cover} data-cover="">
          <PaperPhoto src={cover.src} alt={cover.alt} sizes={COVER_SIZES} first />
          {cover.caption !== '' && (
            <figcaption className={`${print.meta} ${styles.caption}`}>{cover.caption}</figcaption>
          )}
        </figure>
      )}
    </>
  );
}
