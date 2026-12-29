import 'server-only';
import type { GuideTopic } from '@motorent/contracts/articles';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { getGuideEntriesOrThrow } from '~/lib/api/articles-data';
import { guideListLanguagePaths } from '~/lib/seo/guide-paths';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { breadcrumbs } from '~/lib/seo/structured-data';
import { localizedUrl } from '~/lib/seo/urls';
import { loadGuideList } from './guide-list';
import { TOPIC_SLUGS } from './guide-topics';

export interface GuideListAddress {
  locale: Locale;
  page: number;
  /** The one topic the page is about; every guide without it. */
  topic?: GuideTopic | undefined;
}

/** The path of a page that lists guides. */
export function guideListPath({ topic, page }: Omit<GuideListAddress, 'locale'>): string {
  return topic === undefined
    ? ROUTES.guidesPage(page)
    : ROUTES.guideTopic(TOPIC_SLUGS[topic], page);
}

/**
 * The metadata of a page that lists guides: its own name, address and languages, those that have
 * that very page. A page the language does not have answers 404 and says nothing.
 */
export async function guideListMetadata(address: GuideListAddress): Promise<Metadata> {
  const { locale, page, topic } = address;
  const list = await loadGuideList(address);
  if (list === null) return {};
  const t = await getTranslations({ locale, namespace: 'guides' });
  const title = topic === undefined ? t('title') : t(`topics.${topic}.name`);
  const description = topic === undefined ? t('description') : t(`topics.${topic}.intro`);
  const path = guideListPath(address);
  return sitePageMetadata({
    locale,
    path,
    title: page === 1 ? title : t('pagedTitle', { title, page }),
    // A search engine takes pages that describe themselves with the same words for copies.
    description:
      page === 1 ? description : t('pagedDescription', { page, pages: list.pages, description }),
    languagePaths: guideListLanguagePaths(await getGuideEntriesOrThrow(), path),
  });
}

/** Where a topic's page is, for the structured data: Home, Travel guides, the topic. */
export async function topicBreadcrumbs(topic: GuideTopic, locale: Locale) {
  const t = await getTranslations({ locale });
  const url = (path: string) => localizedUrl(serverEnv().SITE_URL, locale, path);
  return breadcrumbs([
    { name: t('nav.home'), url: url(ROUTES.home) },
    { name: t('guides.title'), url: url(ROUTES.guides) },
    { name: t(`guides.topics.${topic}.name`), url: url(guideListPath({ topic, page: 1 })) },
  ]);
}
