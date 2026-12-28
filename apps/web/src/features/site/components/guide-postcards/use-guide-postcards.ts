import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { guideEntriesOf } from '~/lib/api/articles-data';
import { articleCover } from '~/lib/photos/article-photos';
import type { GuidePostcardsProps } from './use-guide-postcards-view';

/**
 * The language tag a postmark's date is written in, where it is not the page's own: English as
 * Britain writes it, the day before the month ("28 DEC"), as the postmark of the board.
 */
const POSTMARK_TAGS: Partial<Record<Locale, string>> = { en: 'en-GB' };

/** How many guides frame 5 shows: one large postcard and two small ones on the wide board. */
export const GUIDE_POSTCARD_LIMIT = 3;

/**
 * Frame 5's words and guides (spec §5.4 row 5), worked out on the server: the guides published in
 * the page's language, the newest first, at most GUIDE_POSTCARD_LIMIT; null without one, and the
 * story goes on without the frame. Each postcard links to its guide; its postmark gives the day
 * and short month it was published, in the shop's time zone and in capitals, as the language
 * writes them (POSTMARK_TAGS); its cover is the guide's first image the site may serve, or none.
 */
export function useGuidePostcards(
  entries: readonly PublicArticleEntry[],
  locale: Locale,
): GuidePostcardsProps | null {
  const t = useTranslations('story.guides');
  const newest = guideEntriesOf(entries, locale).slice(0, GUIDE_POSTCARD_LIMIT);
  if (newest.length === 0) return null;

  const tag = localeSettings[locale].languageTag;
  const day = new Intl.DateTimeFormat(POSTMARK_TAGS[locale] ?? tag, {
    day: 'numeric',
    month: 'short',
    timeZone: SHOP_TIME_ZONE,
  });
  const upper = (text: string) => text.toLocaleUpperCase(tag);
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
