import type { MetadataRoute } from 'next';
import { serverEnv } from '~/config/env/server-env';
import { locales } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { getGuideEntries } from '~/lib/api/articles-data';
import { getBikeModels } from '~/lib/api/site-data';
import { guideLanguagePaths, guideListLanguagePaths } from '~/lib/seo/guide-paths';
import { languageAlternates, localizedUrl } from '~/lib/seo/urls';

export const dynamic = 'force-dynamic';

/** The site's pages that are always there; each bike model and guide adds its own. */
const PAGES = [ROUTES.home, ROUTES.bikes, ROUTES.prices, ROUTES.privacy];

/**
 * Every page in every language with its alternates (§6.6.6). Read per request: a new model or guide
 * is listed as soon as the api has it; without the api the pages are still listed. A guide is listed
 * only in the languages it is published in, with the alternates it has.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = serverEnv().SITE_URL;
  const [models, guides] = await Promise.all([getBikeModels(), getGuideEntries()]);
  const paths = [...PAGES, ...models.map((model) => ROUTES.bike(model.slug))];
  const pages = paths.flatMap((path) => {
    const languages = languageAlternates(siteUrl, path);
    return locales.map((locale) => ({
      url: localizedUrl(siteUrl, locale, path),
      alternates: { languages },
    }));
  });
  const listPaths = guideListLanguagePaths(guides);
  const listAlternates = { languages: languageAlternates(siteUrl, listPaths) };
  const guideList = locales.flatMap((locale) =>
    listPaths[locale] === undefined
      ? []
      : [{ url: localizedUrl(siteUrl, locale, ROUTES.guides), alternates: listAlternates }],
  );
  const guidePages = guides.map((entry) => ({
    url: localizedUrl(siteUrl, entry.locale, ROUTES.guide(entry.slug)),
    lastModified: new Date(entry.publishedAt),
    alternates: { languages: languageAlternates(siteUrl, guideLanguagePaths(entry)) },
  }));
  return [...pages, ...guideList, ...guidePages];
}
