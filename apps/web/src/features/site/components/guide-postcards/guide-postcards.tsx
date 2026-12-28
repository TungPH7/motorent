'use client';

import Image from 'next/image';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { storyObjectHref, type StoryObjectId } from '~/lib/story/story-object-ids';
import styles from './guide-postcards.module.css';
import { useGuidePostcardsView, type GuidePostcardsProps } from './use-guide-postcards-view';

/** The arc the postmark's city runs on, between its two rings, from the left over the top. */
const POSTMARK_ARC = 'M14 50 a36 36 0 1 1 72 0';

/**
 * Frame 5, the newest guides as postcards (spec §5.4 row 5, board StoryA): on a dotted journal,
 * each guide a postcard of paper, its cover on the front (a text postcard without one), its title,
 * description and cue on the back, the stamp and the postmark in the corner. Each postcard is one
 * link, its title, stretched over the card; the stamp, the postmark, the tape and the cue are for
 * the eye only. Then the link to every guide.
 */
export function GuidePostcards({
  spriteUrl,
  ...props
}: GuidePostcardsProps & { spriteUrl: string }) {
  const { title, allGuides, readGuide, place } = props;
  const { titleId, placeSize, postcards } = useGuidePostcardsView(props);
  const object = (id: StoryObjectId) => storyObjectHref(spriteUrl, id);
  const arrow = (
    <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <use href={object('arrow')} />
    </svg>
  );

  return (
    <section className={styles.frame} aria-labelledby={titleId}>
      <div className={styles.journal}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <ul role="list" className={styles.cards}>
          {postcards.map((card) => (
            <li key={card.href} className={styles.card} data-cover={card.cover ? 'photo' : 'none'}>
              {card.cover && (
                <span className={styles.front} data-front="">
                  <Image
                    src={card.cover.src}
                    alt=""
                    fill
                    loading="lazy"
                    sizes={card.sizes.front}
                    className={styles.frontPhoto}
                  />
                </span>
              )}
              <div className={styles.back}>
                <span className={styles.marks} aria-hidden="true">
                  <span className={styles.stamp} data-stamp="">
                    <svg className={styles.stampPaper} viewBox="0 0 78 94" focusable="false">
                      <use href={object('postage-stamp')} />
                    </svg>
                    {card.cover && (
                      <span className={styles.stampWindow}>
                        <Image
                          src={card.cover.src}
                          alt=""
                          fill
                          loading="lazy"
                          sizes={card.sizes.stamp}
                          className={styles.stampPhoto}
                        />
                      </span>
                    )}
                  </span>
                  <svg
                    className={styles.postmark}
                    viewBox="0 0 200 100"
                    focusable="false"
                    data-postmark=""
                  >
                    <use href={object('postmark')} />
                    <defs>
                      <path id={card.arcId} d={POSTMARK_ARC} />
                    </defs>
                    <text
                      className={styles.postmarkText}
                      fontSize={placeSize}
                      fontWeight="800"
                      letterSpacing="2"
                    >
                      <textPath href={`#${card.arcId}`} startOffset="50%" textAnchor="middle">
                        {place}
                      </textPath>
                    </text>
                    <text
                      className={styles.postmarkText}
                      x="50"
                      y="50"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={card.dateSize}
                      fontWeight="850"
                      data-postmark-date=""
                    >
                      {card.date}
                    </text>
                  </svg>
                </span>
                <h3 className={styles.cardTitle}>
                  <Link href={card.href} className={styles.link}>
                    {card.title}
                  </Link>
                </h3>
                <p className={styles.description}>{card.description}</p>
                <span className={styles.cue} aria-hidden="true" data-cue="">
                  {readGuide}
                  {arrow}
                </span>
              </div>
              {card.taped && <span className={styles.tape} aria-hidden="true" data-tape="" />}
            </li>
          ))}
        </ul>
        <Link href={ROUTES.guides} className={styles.all}>
          {allGuides}
          {arrow}
        </Link>
      </div>
    </section>
  );
}
