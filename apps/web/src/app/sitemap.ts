import type { MetadataRoute } from 'next';
import { serverEnv } from '~/config/env/server-env';
import { locales } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { getBikeModels } from '~/lib/api/site-data';
import { languageAlternates, localizedUrl } from '~/lib/seo/urls';

export const dynamic = 'force-dynamic';

/** The site's pages that are always there; each bike model adds its own. */
const PAGES = [ROUTES.home, ROUTES.bikes, ROUTES.prices, ROUTES.privacy];

/**
 * Every page in every language with its alternates (§6.6.6). Read per request: a new model is
 * listed as soon as the api has it; without the api the pages are still listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = serverEnv().SITE_URL;
  const models = await getBikeModels();
  const paths = [...PAGES, ...models.map((model) => ROUTES.bike(model.slug))];
  return paths.flatMap((path) => {
    const languages = languageAlternates(siteUrl, path);
    return locales.map((locale) => ({
      url: localizedUrl(siteUrl, locale, path),
      alternates: { languages },
    }));
  });
}
