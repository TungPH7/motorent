import { shopValueId, type ShopValue, type ShopValueRef } from '@motorent/contracts/shop-values';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '~/config/i18n';
import { shopValueText } from '~/lib/format/shop-value';

/**
 * What writes a shop's number as text in a language, for the places that need an article's words
 * as a string (structured data) and not as elements; the words come from the site's messages, as
 * the article body's own numbers do.
 */
export async function shopValueWriter(
  shopValues: Record<string, ShopValue | null>,
  locale: Locale,
): Promise<(ref: ShopValueRef) => string> {
  const [t, tFooter] = await Promise.all([
    getTranslations({ locale, namespace: 'guides' }),
    getTranslations({ locale, namespace: 'footer' }),
  ]);
  const labels = {
    closed: tFooter('closed'),
    distance: (km: number) => t('distanceKm', { km }),
    dayRange: (from: string, to: string) => t('dayRange', { from, to }),
    hoursGroup: (days: string, hours: string) => t('hoursGroup', { days, hours }),
  };
  return (ref) => shopValueText(shopValues[shopValueId(ref)], locale, labels);
}
