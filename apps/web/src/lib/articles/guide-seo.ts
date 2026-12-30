import 'server-only';
import type { GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { getTranslations } from 'next-intl/server';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { articleCover } from '~/lib/photos/article-photos';
import { blogPosting, breadcrumbs } from '~/lib/seo/structured-data';
import { localizedUrl } from '~/lib/seo/urls';
import { TOPIC_SLUGS } from './guide-topics';

/** A page above a guide: its name, and its path without the language. */
export interface TrailPage {
  name: string;
  href: string;
}

/**
 * The pages above a guide: Home, Travel guides, and its topic's when that has a page. The one list
 * for the breadcrumb on the page and the one in the structured data.
 */
export async function guideTrail(topic: GuideTopic | null, locale: Locale): Promise<TrailPage[]> {
  const t = await getTranslations({ locale });
  return [
    { name: t('nav.home'), href: ROUTES.home },
    { name: t('guides.title'), href: ROUTES.guides },
    ...(topic === null
      ? []
      : [{ name: t(`guides.topics.${topic}.name`), href: ROUTES.guideTopic(TOPIC_SLUGS[topic]) }]),
  ];
}

export interface GuideDataInput {
  article: PublicArticle;
  locale: Locale;
  trail: readonly TrailPage[];
  shopName: string;
  hasAboutPage: boolean;
}

/** The structured data of a guide: the trail to it, and the guide as a BlogPosting. */
export function guideData({ article, locale, trail, shopName, hasAboutPage }: GuideDataInput) {
  const siteUrl = serverEnv().SITE_URL;
  const url = localizedUrl(siteUrl, locale, ROUTES.guide(article.slug));
  return {
    breadcrumb: breadcrumbs([
      ...trail.map(({ name, href }) => ({ name, url: localizedUrl(siteUrl, locale, href) })),
      { name: article.title, url },
    ]),
    posting: blogPosting({
      url,
      headline: article.title,
      description: article.description,
      locale,
      siteUrl,
      shopName,
      authorName: article.authorName,
      authorUrl: hasAboutPage ? localizedUrl(siteUrl, locale, ROUTES.about) : undefined,
      image: articleCover(article.cover),
      firstPublishedAt: article.firstPublishedAt,
      updatedAt: article.publishedAt,
    }),
  };
}
