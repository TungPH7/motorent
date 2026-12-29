import { Link } from '~/i18n/navigation';
import type { GuideCard } from '../paper/guide-card';
import { GuideMeta } from '../paper/guide-meta';
import { Headline } from '../paper/headline';
import { PaperPhoto } from '../paper/paper-photo';
import print from '../paper/paper-type.module.css';
import styles from './photo-story.module.css';

/** A guide with its photo above its headline. */
export function PhotoStory({ guide, sizes }: { guide: GuideCard; sizes: string }) {
  return (
    <article className={styles.story}>
      <Link href={guide.href} className={`${print.link} ${styles.link}`}>
        {guide.photo !== null && <PaperPhoto src={guide.photo} sizes={sizes} />}
        <Headline as="h2" title={guide.title} className={styles.title} />
      </Link>
      <p className={print.text}>{guide.description}</p>
      <GuideMeta guide={guide} topic={guide.topic} minutes={guide.minutes} />
    </article>
  );
}
