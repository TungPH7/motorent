import type { Metadata } from 'next';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { getSite } from '~/lib/api/site-data';
import { shopNameFor } from '~/lib/site/shop-name-for';
import { pageMetadata } from './page-metadata';
import type { LanguagePaths } from './urls';

/** pageMetadata with the site's address and the shop's name filled in, for generateMetadata. */
export async function sitePageMetadata(input: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  imagePath?: string;
  languagePaths?: LanguagePaths;
}): Promise<Metadata> {
  const site = await getSite();
  return pageMetadata({
    ...input,
    siteUrl: serverEnv().SITE_URL,
    siteName: await shopNameFor(site, input.locale),
  });
}
