import type { PublicSite } from '@motorent/contracts/public-site';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '~/config/i18n';
import { shopDisplayName } from './shop-name';

/** The shop's name for titles and structured data: the page language's plain name until set. */
export async function shopNameFor(site: PublicSite, locale: Locale): Promise<string> {
  const name = shopDisplayName(site);
  if (name) return name;
  const t = await getTranslations({ locale, namespace: 'site' });
  return t('fallbackName');
}
