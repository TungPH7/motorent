import { Link } from '~/i18n/navigation';
import type { GuideCard } from '../paper/guide-card';
import { GuideMeta } from '../paper/guide-meta';
import { Headline } from '../paper/headline';
import { leadPlace, type LeadBeside } from '../paper/headline-places';
import { PaperPhoto } from '../paper/paper-photo';
import { Steady } from '../paper/steady';
import print from '../paper/paper-type.module.css';
import styles from './lead-story.module.css';

/** The photo is cropped to its box, so it is wider than the box where the box is taller. */
const PHOTO_SIZES: Record<LeadBeside, string> = {
  colour: '(min-width: 90rem) 56rem, (min-width: 64rem) 62vw, 125vw',
  stories: '(min-width: 90rem) 71rem, (min-width: 64rem) 79vw, 125vw',
  none: '(min-width: 90rem) 75rem, (min-width: 64rem) 84vw, 125vw',
};

/** The story that leads the page: its headline on strips of yellow laid over its photo. */
export function LeadStory({ guide, beside }: { guide: GuideCard; beside: LeadBeside }) {
  return (
    <article className={styles.lead} data-photo={guide.photo === null ? undefined : 'true'}>
      <Link href={guide.href} className={`${print.link} ${print.hit} ${styles.link}`}>
        {guide.photo !== null && <PaperPhoto src={guide.photo} sizes={PHOTO_SIZES[beside]} first />}
        <Headline
          as="h2"
          title={guide.title}
          place={leadPlace(beside, guide.photo !== null)}
          className={styles.title}
        >
          <span className={styles.strip}>{guide.title}</span>
        </Headline>
      </Link>
      <div>
        <p className={styles.description}>
          <Steady words={guide.description} />
        </p>
        <GuideMeta guide={guide} topic={guide.topic} minutes={guide.minutes} />
      </div>
    </article>
  );
}
