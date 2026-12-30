import type { GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import type { Locale } from '~/config/i18n';
import { guideCard } from '../paper/guide-card';
import { Headline } from '../paper/headline';
import { HEADLINE_PLACES, type RowPlace } from '../paper/headline-places';
import { PhotoStory } from '../paper/photo-story';
import styles from './related-guides.module.css';

/** The photo's share of the sheet: the second of two has the wide place, as drawn. */
const SIZES = {
  narrow: '(min-width: 90rem) 31rem, (min-width: 64rem) 35vw, 100vw',
  wide: '(min-width: 90rem) 42rem, (min-width: 64rem) 47vw, 100vw',
} satisfies Partial<Record<RowPlace, string>>;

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
  const placeOf = (index: number) => (index === 0 && guides.length > 1 ? 'narrow' : 'wide');
  const shared = topic !== null && guides.every((guide) => guide.topic === topic);
  return (
    <section aria-labelledby={titleId} className={styles.related}>
      <Headline
        as="h2"
        id={titleId}
        title={t(`related.${shared ? topic : 'ALL'}`)}
        place={HEADLINE_PLACES.related}
        className={styles.title}
      />
      <div className={styles.guides} data-count={guides.length}>
        {guides.map((guide, index) => (
          <PhotoStory
            key={guide.id}
            guide={guideCard(guide, locale, t)}
            as="h3"
            place={placeOf(index)}
            sizes={SIZES[placeOf(index)]}
          />
        ))}
      </div>
    </section>
  );
}
