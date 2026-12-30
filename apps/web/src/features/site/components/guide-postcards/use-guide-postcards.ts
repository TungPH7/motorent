import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { guideEntriesOf } from '~/lib/api/articles-data';
import { articleCover } from '~/lib/photos/article-photos';
import type { GuidePostcardsProps } from './use-guide-postcards-view';

/** How many guides frame 5 shows: one large postcard and two small ones on the wide board. */
export const GUIDE_POSTCARD_LIMIT = 3;

/** The frame answers "where to ride": a guide to licences or food is no postcard of a road. */
const POSTCARD_TOPIC = 'ROAD_TRIPS' satisfies PublicArticleEntry['topic'];

/**
 * Frame 5's words and guides (spec §5.4 row 5), worked out on the server: the road trips published
 * in the page's language, the newest first, at most GUIDE_POSTCARD_LIMIT; null without one, and the
 * story goes on without the frame. Each postcard links to its guide; its postmark gives the day
 * and short month it was published, in the shop's time zone and in capitals, as the language
 * writes them (`dateTag`: "28 DEC"); its cover is the guide's first image the site may serve, or none.
 */
export function useGuidePostcards(
  entries: readonly PublicArticleEntry[],
  locale: Locale,
): GuidePostcardsProps | null {
  const t = useTranslations('story.guides');
  const newest = guideEntriesOf(entries, locale)
    .filter(({ topic }) => topic === POSTCARD_TOPIC)
    .slice(0, GUIDE_POSTCARD_LIMIT);
  if (newest.length === 0) return null;

  const { languageTag, dateTag } = localeSettings[locale];
  const day = new Intl.DateTimeFormat(dateTag, {
    day: 'numeric',
    month: 'short',
    timeZone: SHOP_TIME_ZONE,
  });
  const upper = (text: string) => text.toLocaleUpperCase(languageTag);
  return {
    title: t('title'),
    allGuides: t('allGuides'),
    readGuide: t('readGuide'),
    place: upper(t('place')),
    cards: newest.map((entry) => ({
      href: ROUTES.guide(entry.slug),
      title: entry.title,
      description: entry.description,
      date: upper(day.format(new Date(entry.publishedAt))),
      cover: articleCover(entry.cover),
    })),
  };
}
