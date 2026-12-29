import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { MINUTES_PER_HOUR } from '@motorent/contracts/pricing';
import type { useTranslations } from 'next-intl';
import { wordmarkUnits } from '~/components/layout/shop-wordmark/wordmark-units';
import { localeSettings, type Locale } from '~/config/i18n';
import { posterOrder } from '~/lib/bikes/poster-order';
import { shortName } from '~/lib/bikes/short-name';
import { formatVnd, formatVndNumber } from '~/lib/format/money';
import { startsWithVowelSound } from '~/lib/format/vowel-sound';
import { dayText, type DayText } from '~/lib/prices/day-text';
import { hourPrices, type HourPriceGroup } from '~/lib/prices/hour-prices';
import { LATE_EXAMPLE_HOURS, LATE_EXAMPLE_MINUTES, lateDial } from '~/lib/prices/late-dial';
import { PUMP_ART_URL } from '~/lib/prices/pump-art';
import { PRICE_TIERS, TIER_SAMPLE_DAYS, type PriceTierKey } from '~/lib/prices/price-tier';

/** The title breaks in two on a wide screen, however short it is. */
const ALWAYS_TWO_LINES = 0;

type PricesTranslator = ReturnType<typeof useTranslations<'prices'>>;

export interface LateRule {
  title: string;
  text: string;
}

/** The dial of the first bike for the days of one tier, its amounts written by the server. */
export interface LateTierView {
  paidUntilHour: number;
  /** "150.000 ₫": the most a late day costs. */
  day: string;
  /** What is due for the example, and its digits for the leaves. */
  fee: string;
  digits: string[];
  /** Beside the dial: where its hand is, and what that costs. */
  hand: string;
  /** The same on a phone, where the dial stands under the words. */
  example: DayText;
}

export interface LateDialView {
  /** Which bike the dial shows, and for how many days. */
  intro: DayText;
  oneDay: string;
  shopName: string;
  place: string;
  /** The address of the pump's drawing. */
  art: string;
  /** Null for days the bike is not rented for. */
  tiers: Record<PriceTierKey, LateTierView | null>;
}

/** Everything the late-return section shows, as plain data for the browser. */
export interface LateView {
  title: string;
  /** How wide the title runs in two lines, in letters. */
  titleUnits: number;
  free: LateRule;
  hourly: LateRule;
  day: LateRule;
  /** Null without a bike rented by the hour first on the page. */
  dial: LateDialView | null;
}

export interface LateViewContext {
  locale: Locale;
  shopName: string;
  t: PricesTranslator;
}

export function lateView(
  models: readonly PublicBikeModel[],
  { locale, shopName, t }: LateViewContext,
): LateView {
  const title = t('late.title');
  return {
    title,
    titleUnits: wordmarkUnits(title, ALWAYS_TWO_LINES),
    free: { title: t('late.free.title'), text: t('late.free.text') },
    hourly: { title: t('late.hourly.title'), text: hourlyText(models, locale, t) },
    day: { title: t('late.day.title'), text: t('late.day.text') },
    dial: dialView(models, { locale, shopName, t }),
  };
}

/** "For each hour you start: 30.000 ₫ on the Evo and the Lead, 25.000 ₫ on the Sirius." */
function hourlyText(
  models: readonly PublicBikeModel[],
  locale: Locale,
  t: PricesTranslator,
): string {
  const prices = hourPrices(posterOrder(models).map(({ model }) => model));
  const list = new Intl.ListFormat(localeSettings[locale].languageTag, { type: 'conjunction' });
  const group = ({ hourVnd, names }: HourPriceGroup) =>
    t('late.hourly.on', {
      price: formatVnd(hourVnd),
      bikes: list.format(names.map((bike) => t('late.hourly.bike', { bike }))),
    });
  switch (prices?.kind) {
    case undefined:
      return t('late.hourly.unknown');
    case 'same':
      return t('late.hourly.text', { prices: formatVnd(prices.hourVnd) });
    case 'some':
      return t('late.hourly.some', { price: formatVnd(prices.hourVnd) });
    case 'range':
      return t('late.hourly.range', {
        low: formatVndNumber(prices.lowVnd),
        high: formatVnd(prices.highVnd),
      });
    case 'groups':
      return t('late.hourly.text', {
        prices: prices.groups
          .map(group)
          .reduce((first, second) => t('late.hourly.both', { first, second })),
      });
  }
}

function dialView(
  models: readonly PublicBikeModel[],
  { locale, shopName, t }: LateViewContext,
): LateDialView | null {
  const model = posterOrder(models)[0]?.model;
  if (!model) return null;
  const bike = shortName(model.name);
  const vowel = startsWithVowelSound(bike) ? 'yes' : 'no';
  const time = t('late.time', {
    h: Math.floor(LATE_EXAMPLE_MINUTES / MINUTES_PER_HOUR),
    m: LATE_EXAMPLE_MINUTES % MINUTES_PER_HOUR,
  });
  const tier = (key: PriceTierKey): LateTierView | null => {
    const dial = lateDial(model, TIER_SAMPLE_DAYS[key]);
    if (!dial) return null;
    const sum = dial.capped
      ? t('late.capped', {
          count: LATE_EXAMPLE_HOURS,
          price: formatVnd(LATE_EXAMPLE_HOURS * model.hourVnd),
        })
      : t('late.hours', { count: LATE_EXAMPLE_HOURS });
    return {
      paidUntilHour: dial.paidUntilHour,
      day: formatVnd(dial.dayVnd),
      fee: formatVnd(dial.exampleVnd),
      digits: [...String(dial.exampleVnd)],
      hand: t('late.hand', { time, sum }),
      example: dayText((n) => t('late.example', { vowel, bike, n, time, sum })),
    };
  };
  const [day, week, month] = PRICE_TIERS.map(tier);
  const tiers = { day: day ?? null, week: week ?? null, month: month ?? null };
  if (Object.values(tiers).every((shown) => shown === null)) return null;
  return {
    intro: dayText((n) => t('late.intro', { vowel, bike, n })),
    oneDay: t('late.oneDay'),
    shopName: shopName.toLocaleUpperCase(localeSettings[locale].languageTag),
    place: t('late.place'),
    art: PUMP_ART_URL,
    tiers,
  };
}
