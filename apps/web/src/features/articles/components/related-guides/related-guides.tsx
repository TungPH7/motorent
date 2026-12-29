import type { GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import type { Locale } from '~/config/i18n';
import { guideCard } from '../paper/guide-card';
import print from '../paper/paper-type.module.css';
import { PhotoStory } from '../paper/photo-story';
import styles from './related-guides.module.css';

/** The photo's share of the sheet: the second of two has the wide place, as drawn. */
const NARROW_SIZES = '(min-width: 90rem) 31rem, (min-width: 64rem) 35vw, 100vw';
const WIDE_SIZES = '(min-width: 90rem) 42rem, (min-width: 64rem) 47vw, 100vw';

export interface RelatedGuidesProps {
  /** The topic of the guide they follow. */
  topic: GuideTopic | null;
  /** The guides to read next (lib/articles/related-guides), each with a cover the site may serve. */
  guides: readonly PublicArticleEntry[];
  locale: Locale;
}

/** The foot of a guide: what to read next, under the topic's name when they are all about it. */
export function RelatedGuides({ topic, guides, locale }: RelatedGuidesProps) {
  const t = useTranslations('guides');
  const titleId = useId();
  if (guides.length === 0) return null;
  const shared = topic !== null && guides.every((guide) => guide.topic === topic);
  return (
    <section aria-labelledby={titleId} className={styles.related}>
      <h2 id={titleId} className={`${print.headline} ${styles.title}`}>
        {t(`related.${shared ? topic : 'ALL'}`)}
      </h2>
      <div className={styles.guides} data-count={guides.length}>
        {guides.map((guide, index) => (
          <PhotoStory
            key={guide.id}
            guide={guideCard(guide, locale, t)}
            as="h3"
            sizes={index === 0 && guides.length > 1 ? NARROW_SIZES : WIDE_SIZES}
          />
        ))}
      </div>
    </section>
  );
}
