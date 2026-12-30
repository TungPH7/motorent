import { SITE_PAGES } from '@motorent/contracts/articles';
import type { MetadataRoute } from 'next';
import { serverEnv } from '~/config/env/server-env';
import { locales } from '~/config/i18n';
import { PAGE_PATHS, ROUTES } from '~/config/routes';
import { getArticleEntries } from '~/lib/api/articles-data';
import { getBikeModels } from '~/lib/api/site-data';
import { isPageEntry } from '~/lib/articles/page-entries';
import { guideLanguagePaths, guideLists } from '~/lib/seo/guide-paths';
import { pageLanguagePaths } from '~/lib/seo/page-paths';
import { languageAlternates, localizedUrl } from '~/lib/seo/urls';

export const dynamic = 'force-dynamic';

/**
 * The site's pages that are always there, in every language; each bike model, guide and CMS page
 * adds its own. The privacy page is always there: without a CMS article it shows its built-in text.
 */
const PAGES = [ROUTES.home, ROUTES.bikes, ROUTES.prices, ROUTES.privacy];

/** The pages a CMS article makes; privacy is not one of them, it is in PAGES. */
const CMS_PAGES = SITE_PAGES.filter((page) => page !== 'PRIVACY');

/**
 * Every page in every language with its alternates (§6.6.6). Read per request: a new model or guide
 * is listed as soon as the api has it; without the api the pages are still listed. A guide, or
 * about, contact, FAQ and terms, is listed only in the languages it is published in, with the
 * alternates it has; so is each page that lists the guides, or those of a topic.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = serverEnv().SITE_URL;
  const [models, entries] = await Promise.all([getBikeModels(), getArticleEntries()]);
  const guides = entries.filter((entry) => entry.kind === 'GUIDE');
  const paths = [...PAGES, ...models.map((model) => ROUTES.bike(model.slug))];
  const pages = paths.flatMap((path) => {
    const languages = languageAlternates(siteUrl, path);
    return locales.map((locale) => ({
      url: localizedUrl(siteUrl, locale, path),
      alternates: { languages },
    }));
  });
  const cmsPages = CMS_PAGES.flatMap((page) => {
    const languagePaths = pageLanguagePaths(entries, page);
    const alternates = { languages: languageAlternates(siteUrl, languagePaths) };
    return locales.flatMap((locale) => {
      const entry = entries.find((candidate) => isPageEntry(candidate, page, locale));
      return entry
        ? [
            {
              url: localizedUrl(siteUrl, locale, PAGE_PATHS[page]),
              lastModified: new Date(entry.publishedAt),
              alternates,
            },
          ]
        : [];
    });
  });
  const guideListPages = guideLists(guides).flatMap(({ path, locales: present }) => {
    const paths = Object.fromEntries(present.map((locale) => [locale, path]));
    const alternates = { languages: languageAlternates(siteUrl, paths) };
    return present.map((locale) => ({ url: localizedUrl(siteUrl, locale, path), alternates }));
  });
  const guidePages = guides.map((entry) => ({
    url: localizedUrl(siteUrl, entry.locale, ROUTES.guide(entry.slug)),
    lastModified: new Date(entry.publishedAt),
    alternates: { languages: languageAlternates(siteUrl, guideLanguagePaths(entry)) },
  }));
  return [...pages, ...cmsPages, ...guideListPages, ...guidePages];
}
