import { MONTH_TIER_FROM_DAYS, WEEK_TIER_FROM_DAYS } from '@motorent/contracts/pricing';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { planPrice } from '~/lib/bikes/plans';
import { deliveryRuleView } from '~/lib/format/delivery';
import { formatVnd } from '~/lib/format/money';
import { zoomForRadius } from '~/lib/map/tile-layout';
import { shopDisplayName } from '~/lib/site/shop-name';
import type { PriceReceiptProps, ReceiptLine } from './use-price-receipt-view';

/** How many models the receipt lists; the prices page has them all. */
export const PRICE_RECEIPT_LIMIT = 6;
/** A bike back less than this many hours late costs nothing more (contracts' lateFee). */
export const LATE_FREE_HOURS = 1;

/** The longer plans under a model's day price, each with the days its price is for. */
const LONGER_PLANS = [
  { plan: 'week', days: WEEK_TIER_FROM_DAYS },
  { plan: 'month', days: MONTH_TIER_FROM_DAYS },
] as const;

/**
 * Frame 6's words and numbers (spec §5.4 row 6), worked out on the server: the models rented by
 * the day, in the site's order, at most PRICE_RECEIPT_LIMIT, each with its day price and the week
 * and month prices the shop offers; the delivery rule in rows, none while it is unknown; the free
 * late return. The map, and the sentences about its circle, come only when the shop's point is set
 * and delivery is free within a distance, then paid (the prices page's condition). Null when no
 * model has a day price, and the story goes on without the frame.
 */
export function usePriceReceipt(
  site: PublicSite,
  models: readonly PublicBikeModel[],
  locale: Locale,
): PriceReceiptProps | null {
  const t = useTranslations('story.prices');
  const tPrices = useTranslations('prices');
  const tMap = useTranslations('map');
  const tHome = useTranslations('home');
  const tSite = useTranslations('site');
  const listed = models.filter((model) => model.dayVnd > 0).slice(0, PRICE_RECEIPT_LIMIT);
  if (listed.length === 0) return null;

  const upper = (text: string) => text.toLocaleUpperCase(localeSettings[locale].languageTag);
  const vnd = (amount: number) => formatVnd(amount, locale);
  const free = upper(t('free'));
  const rule = deliveryRuleView(site.delivery);

  const deliveryRows = (): ReceiptLine[] => {
    switch (rule?.key) {
      case 'delivery':
        return [
          { label: t('deliveryWithin', { freeKm: rule.freeKm }), value: free },
          { label: t('deliveryFarther'), value: vnd(rule.perKmVnd) },
        ];
      case 'deliveryAlwaysFree':
        return [{ label: t('deliveryAlways'), value: free }];
      case 'deliveryPaid':
        return [{ label: t('deliveryPaid'), value: vnd(rule.perKmVnd) }];
      case undefined:
        return [];
    }
  };

  const map =
    site.mapPoint !== null && rule?.key === 'delivery'
      ? {
          center: site.mapPoint,
          zoom: zoomForRadius(site.mapPoint.lat, site.delivery.freeDistanceMeters),
          circleMeters: site.delivery.freeDistanceMeters,
          caption: tPrices('deliveryMap', { freeKm: rule.freeKm }),
          labels: { open: tMap('open'), attribution: tMap('attribution') },
          note: t('note', { freeKm: rule.freeKm }),
          farther: t('farther', { perKm: vnd(rule.perKmVnd) }),
        }
      : null;

  // The free part is the distance by road; the circle, as the crow flies, only pictures it.
  const lead = [t('lead')];
  if (map !== null && rule?.key === 'delivery') lead.push(t('leadCircle', { freeKm: rule.freeKm }));

  return {
    title: t('title'),
    lead,
    shopName: upper(shopDisplayName(site) || tSite('fallbackName')),
    heading: upper(t('heading')),
    models: listed.map((model) => ({
      name: model.name,
      day: t('perDay', { price: vnd(model.dayVnd) }),
      rows: LONGER_PLANS.map(({ plan, days }) => ({ days, price: planPrice(model, plan) }))
        .filter(({ price }) => price > 0)
        .map(({ days, price }) => ({ label: t('days', { n: days }), price: vnd(price) })),
    })),
    delivery: deliveryRows(),
    late: { label: t('late', { n: LATE_FREE_HOURS }), value: free },
    currency: upper(t('currency')),
    thanks: upper(t('thanks')),
    map,
    seePrices: tHome('seePrices'),
  };
}
