import { defaultLocale, isLocale, type Locale } from '~/config/i18n';

/** generateMetadata's language: an unknown one falls back, as the page itself answers 404. */
export async function metadataLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  return isLocale(locale) ? locale : defaultLocale;
}
