import type { SitePage } from '@motorent/contracts/articles';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { PAGE_PATHS, ROUTES } from '~/config/routes';
import { getArticleEntries } from '~/lib/api/articles-data';
import { pageLanguagePaths } from '~/lib/seo/page-paths';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { breadcrumbs } from '~/lib/seo/structured-data';
import { localizedUrl } from '~/lib/seo/urls';

/**
 * The metadata of a site page from its CMS article: its title and description, and the languages
 * it is published in as the alternates. A draft is for the shop's eyes only: it is not indexed, and
 * its canonical and hreflang stay those of the live page. The privacy page lists no languages: it
 * is in every one (its built-in text where there is no article), as the sitemap says.
 */
export async function articlePageMetadata(
  page: SitePage,
  article: PublicArticle,
  locale: Locale,
): Promise<Metadata> {
  const metadata = await sitePageMetadata({
    locale,
    path: PAGE_PATHS[page],
    title: article.title,
    description: article.description,
    ...(page !== 'PRIVACY' && {
      languagePaths: pageLanguagePaths(await getArticleEntries(), page),
    }),
  });
  return article.preview ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

/** The trail Home → the page, for a BreadcrumbList. */
export async function pageBreadcrumbs(page: SitePage, article: PublicArticle, locale: Locale) {
  const t = await getTranslations({ locale, namespace: 'nav' });
  const siteUrl = serverEnv().SITE_URL;
  return breadcrumbs([
    { name: t('home'), url: localizedUrl(siteUrl, locale, ROUTES.home) },
    { name: article.title, url: localizedUrl(siteUrl, locale, PAGE_PATHS[page]) },
  ]);
}
