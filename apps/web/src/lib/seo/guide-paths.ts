import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { locales, type Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { pageCount } from '~/lib/articles/guide-pages';
import { TOPIC_SLUGS, topicCounts } from '~/lib/articles/guide-topics';
import type { LanguagePaths } from './urls';

/** A page that lists guides, and the languages that have that very page. */
export interface GuideListPath {
  path: string;
  locales: Locale[];
}

/** The pages of one list, the first in front, from how many guides each language has in it. */
function pagesOf(
  countOf: (locale: Locale) => number,
  pathOf: (page: number) => string,
): GuideListPath[] {
  const pages = locales.map((locale) => ({ locale, count: pageCount(countOf(locale)) }));
  const most = Math.max(...pages.map(({ count }) => count));
  return Array.from({ length: most }, (_, index) => ({
    path: pathOf(index + 1),
    locales: pages.filter(({ count }) => count > index).map(({ locale }) => locale),
  }));
}

/**
 * Every page that lists guides: those of all the guides, then those of each topic. The one list for
 * hreflang, the sitemap and the language links.
 */
export function guideLists(guides: readonly PublicArticleEntry[]): GuideListPath[] {
  const count = (locale: Locale, of: readonly PublicArticleEntry[]) =>
    of.filter((entry) => entry.locale === locale).length;
  return [
    ...pagesOf((locale) => count(locale, guides), ROUTES.guidesPage),
    ...topicCounts(guides).flatMap(({ topic }) => {
      const ofTopic = guides.filter((entry) => entry.topic === topic);
      return pagesOf(
        (locale) => count(locale, ofTopic),
        (page) => ROUTES.guideTopic(TOPIC_SLUGS[topic], page),
      );
    }),
  ];
}

/** The path of a page that lists guides in each language that has that very page. */
export function guideListLanguagePaths(
  guides: readonly PublicArticleEntry[],
  path: string,
): LanguagePaths {
  const list = guideLists(guides).find((candidate) => candidate.path === path);
  return Object.fromEntries((list?.locales ?? []).map((locale) => [locale, path]));
}

/** A guide's path in each language it is published in, its own slug in each. */
export function guideLanguagePaths(entry: PublicArticleEntry): LanguagePaths {
  const paths: LanguagePaths = {};
  for (const locale of locales) {
    const slug = locale === entry.locale ? entry.slug : entry.alternates[locale];
    if (slug !== undefined) paths[locale] = ROUTES.guide(slug);
  }
  return paths;
}
