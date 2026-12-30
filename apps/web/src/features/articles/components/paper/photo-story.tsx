import { Link } from '~/i18n/navigation';
import type { GuideCard } from './guide-card';
import { GuideMeta } from './guide-meta';
import { Headline } from './headline';
import { storyPlace, type RowPlace } from './headline-places';
import { PaperPhoto } from './paper-photo';
import { Steady } from './steady';
import print from './paper-type.module.css';
import styles from './photo-story.module.css';

export interface PhotoStoryProps {
  guide: GuideCard;
  place: RowPlace;
  sizes: string;
  /** The level of its headline: h3 under a heading of its own section. */
  as?: 'h2' | 'h3';
}

/** A guide with its photo above its headline. */
export function PhotoStory({ guide, place, sizes, as = 'h2' }: PhotoStoryProps) {
  return (
    <article className={styles.story}>
      <Link href={guide.href} className={`${print.link} ${print.hit} ${styles.link}`}>
        {guide.photo !== null && <PaperPhoto src={guide.photo} sizes={sizes} />}
        <Headline as={as} title={guide.title} place={storyPlace(place)} className={styles.title} />
      </Link>
      <p className={print.text}>
        <Steady words={guide.description} />
      </p>
      <GuideMeta guide={guide} topic={guide.topic} minutes={guide.minutes} />
    </article>
  );
}
