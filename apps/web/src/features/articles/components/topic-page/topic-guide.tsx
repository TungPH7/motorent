import { Link } from '~/i18n/navigation';
import type { GuideCard } from '../paper/guide-card';
import { GuideMeta } from '../paper/guide-meta';
import { Headline } from '../paper/headline';
import { topicPlace } from '../paper/headline-places';
import { PaperPhoto } from '../paper/paper-photo';
import { Steady } from '../paper/steady';
import print from '../paper/paper-type.module.css';
import styles from './topic-guide.module.css';

/** The photo's width, a little more than its box: it is cropped to it (topic-tokens.module.css). */
const FIRST_SIZES = '(min-width: 90rem) 40rem, (min-width: 64rem) 44vw, 100vw';
const PHOTO_SIZES = '(min-width: 90rem) 28rem, (min-width: 64rem) 31vw, 100vw';

/**
 * A guide in its topic's list, the first one larger. A wide sheet sets the photo beside the
 * words, a phone over them; without a photo the words stand beside the headline.
 */
export function TopicGuide({
  guide,
  first,
  firstPhoto,
}: {
  guide: GuideCard;
  first: boolean;
  /** Its photo is the page's first, so the largest thing on the first screen. */
  firstPhoto: boolean;
}) {
  return (
    <article
      className={styles.guide}
      data-first={first ? 'true' : undefined}
      data-photo={guide.photo === null ? undefined : 'true'}
    >
      {guide.photo !== null && (
        // The headline is the guide's one link for the keyboard and a screen reader.
        <Link href={guide.href} className={styles.photo} tabIndex={-1} aria-hidden="true">
          <PaperPhoto
            src={guide.photo}
            sizes={first ? FIRST_SIZES : PHOTO_SIZES}
            first={firstPhoto}
          />
        </Link>
      )}
      <Headline
        as="h2"
        title={guide.title}
        place={topicPlace(first, guide.photo !== null)}
        className={styles.title}
      >
        <Link href={guide.href} className={`${print.link} ${print.hit} ${styles.link}`}>
          {guide.title}
        </Link>
      </Headline>
      <div className={styles.words}>
        <p className={print.text}>
          <Steady words={guide.description} />
        </p>
        {/* As drawn: the reading time stands with the photos. */}
        <GuideMeta guide={guide} minutes={guide.photo === null ? null : guide.minutes} />
      </div>
    </article>
  );
}
