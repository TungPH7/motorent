import type { GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import type { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { TOPIC_SLUGS } from '~/lib/articles/guide-topics';
import { keepFrenchMarks } from '~/lib/format/french-marks';
import { articleCover } from '~/lib/photos/article-photos';

/** A topic as its pages name it, and the way to its own page. */
export interface TopicLink {
  topic: GuideTopic;
  name: string;
  href: string;
}

/** A guide as the pages that list them show it, in the words of the page's language. */
export interface GuideCard {
  id: string;
  href: string;
  title: string;
  description: string;
  /** Null when the guide has none: no name then. */
  topic: TopicLink | null;
  /** The day it first went on the web, as the language writes it, and for machines. */
  date: string;
  dateTime: string;
  /** "3 min read"; null when not known. */
  minutes: string | null;
  /** The site's path of its cover; null without one. */
  photo: string | null;
}

export type GuideWords = ReturnType<typeof useTranslations<'guides'>>;

/** "28 December 2026": a moment as its day in Da Nang. */
export function paperDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(localeSettings[locale].dateTag, {
    dateStyle: 'long',
    timeZone: SHOP_TIME_ZONE,
  }).format(new Date(iso));
}

export function topicLink(topic: GuideTopic, t: GuideWords): TopicLink {
  return { topic, name: t(`topics.${topic}.name`), href: ROUTES.guideTopic(TOPIC_SLUGS[topic]) };
}

export function guideCard(entry: PublicArticleEntry, locale: Locale, t: GuideWords): GuideCard {
  const dateTime = entry.firstPublishedAt ?? entry.publishedAt;
  return {
    id: entry.id,
    href: ROUTES.guide(entry.slug),
    title: keepFrenchMarks(entry.title, locale),
    description: entry.description,
    topic: entry.topic && topicLink(entry.topic, t),
    date: paperDate(dateTime, locale),
    dateTime,
    minutes:
      entry.readingMinutes === null ? null : t('minutesToRead', { minutes: entry.readingMinutes }),
    photo: articleCover(entry.cover)?.src ?? null,
  };
}
