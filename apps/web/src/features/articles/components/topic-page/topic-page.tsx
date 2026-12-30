import { useId } from 'react';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { TOPIC_SLUGS } from '~/lib/articles/guide-topics';
// The paper's shared parts in one order on its three pages, this page's own styles after them: the
// build then cuts one stylesheet they share and one for each (scripts/check-stylesheets.mjs).
import { PaperSheet } from '../paper/paper-sheet';
import { GuidePager } from '../guide-pager/guide-pager';
import { GiantTitle } from '../paper/giant-title';
import { Headline } from '../paper/headline';
import { HEADLINE_PLACES } from '../paper/headline-places';
import { Steady } from '../paper/steady';
import { topicTiles } from '../paper/paper-tiles';
import paper from '../paper/paper-tokens.module.css';
import print from '../paper/paper-type.module.css';
import { Trail } from '../paper/trail';
import { TopicGuide } from './topic-guide';
import tokens from './topic-tokens.module.css';
import styles from './topic-page.module.css';
import { useTopicPage, type TopicPageProps } from './use-topic-page';

export type { TopicPageProps };

/**
 * The guides of one topic (approved drawings PaperTopicRoad and PaperTopic): its name and what it is
 * about in its colour, then every guide in a row of its own, with its photo beside it when it has one.
 */
export function TopicPage(props: TopicPageProps) {
  const { topic, list } = props;
  const view = useTopicPage(props);
  const id = useId();
  const quickId = `${id}quick`;
  const moreId = `${id}more`;
  const { quickAnswers, moreTopics } = view;
  const firstPhoto = view.guides.findIndex((guide) => guide.photo !== null);
  const hasFoot = quickAnswers.questions.length > 0 || moreTopics.topics.length > 0;
  return (
    <PaperSheet tiles={topicTiles(topic)}>
      <div className={tokens.tokens}>
        <Trail label={view.trailLabel} items={view.trail} />
        <div className={`${paper.palette} ${styles.head}`} data-topic={topic}>
          <GiantTitle title={view.name} className={styles.title} />
          <p className={styles.about}>
            <Steady words={view.about} />
          </p>
        </div>
        <ol role="list" className={styles.guides}>
          {view.guides.map((guide, index) => (
            <li key={guide.id} className={styles.guide}>
              <TopicGuide guide={guide} first={index === 0} firstPhoto={index === firstPhoto} />
            </li>
          ))}
        </ol>
        {hasFoot && (
          <div className={styles.foot}>
            {quickAnswers.questions.length > 0 && (
              <section aria-labelledby={quickId}>
                <Headline
                  as="h2"
                  id={quickId}
                  title={quickAnswers.title}
                  place={HEADLINE_PLACES.topicFoot}
                  className={styles.heading}
                />
                <ul role="list" className={styles.questions}>
                  {quickAnswers.questions.map(({ question, href }) => (
                    <li key={href}>
                      <Link href={href} className={`${print.text} ${styles.question}`}>
                        {question}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {moreTopics.topics.length > 0 && (
              <section aria-labelledby={moreId}>
                <Headline
                  as="h2"
                  id={moreId}
                  title={moreTopics.title}
                  place={HEADLINE_PLACES.topicFoot}
                  className={styles.heading}
                />
                <ul role="list" className={styles.topics}>
                  {moreTopics.topics.map((other) => (
                    <li key={other.topic}>
                      <Link
                        href={other.href}
                        className={`${paper.palette} ${print.link} ${styles.topic}`}
                        data-topic={other.topic}
                      >
                        {other.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
        <GuidePager
          page={list.page}
          pages={list.pages}
          hrefOf={(page) => ROUTES.guideTopic(TOPIC_SLUGS[topic], page)}
        />
      </div>
    </PaperSheet>
  );
}
