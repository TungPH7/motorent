'use client';

import { useId } from 'react';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { storyObjectHref } from '~/lib/story/story-object-ids';
import styles from './faq-tickets.module.css';
import type { FaqTicketsProps } from './use-faq-tickets';

/**
 * Frame 9, the first questions of the FAQ as ticket stubs (spec §5.4 row 9, board StoryC): each
 * ticket a native <details>, the first one open, its question the heading of the <summary> (the
 * one heading a summary may hold), so the page's outline lists the questions. The tear line and
 * the stub's round button are for the eye only: the browser says itself whether a ticket is open.
 * Then the link to every question, which the wide board sets under the title. The frame brings the
 * room between the tickets and the footer itself (`data-page-end`, read by home-page.module.css).
 */
export function FaqTickets({
  title,
  allQuestions,
  items,
  spriteUrl,
}: FaqTicketsProps & { spriteUrl: string }) {
  const titleId = useId();
  return (
    <section className={styles.frame} aria-labelledby={titleId} data-page-end="">
      <div className={styles.board}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <div className={styles.tickets}>
          {items.map(({ question, answer }, index) => (
            <div key={index} className={styles.holder}>
              <details className={styles.ticket} open={index === 0}>
                <summary className={styles.summary}>
                  <h3 className={styles.question}>{question}</h3>
                  <span className={styles.tear} aria-hidden="true" />
                  <span className={styles.button} aria-hidden="true">
                    <span className={styles.bar} />
                    <span className={styles.bar} />
                  </span>
                </summary>
                <div className={styles.answer}>
                  {answer.map((paragraph, at) => (
                    <p key={at} className={styles.paragraph}>
                      {paragraph}
                    </p>
                  ))}
                </div>
              </details>
            </div>
          ))}
        </div>
        <Link href={ROUTES.faq} className={styles.all}>
          {allQuestions}
          <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <use href={storyObjectHref(spriteUrl, 'arrow')} />
          </svg>
        </Link>
      </div>
    </section>
  );
}
