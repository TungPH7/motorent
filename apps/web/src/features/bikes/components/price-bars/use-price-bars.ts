import { MONTH_TIER_FROM_DAYS, WEEK_TIER_FROM_DAYS } from '@motorent/contracts/pricing';
import type { PublicBikeModel, Rates } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { offeredPlans, type PlanKey } from '~/lib/bikes/plans';
import { formatEstimate, formatVnd } from '~/lib/format/money';

export interface PriceBarsProps {
  model: PublicBikeModel;
  locale: Locale;
  rates: Rates | null;
  now: Date;
}

export type BarKey = Exclude<PlanKey, 'hour'>;

/** One plan as a bar of the drawing. */
export interface PriceBar {
  key: BarKey;
  /** "A week". */
  name: string;
  price: string;
  /** "128.571 ₫ a day"; null for the day's own price. */
  perDay: string | null;
  estimate: string | null;
  /** The bar's length, a share of the page: the plan's price per day against the dearest one's. */
  share: string;
  /** It runs to the page's edge. */
  full: boolean;
  /** The words at the end stand in the bar; else after it. */
  inside: boolean;
}

/** How many days a plan's price is for, as the shop's price rule counts them (spec §6.3.2). */
const DAYS: Record<BarKey, number> = {
  day: 1,
  week: WEEK_TIER_FROM_DAYS,
  month: MONTH_TIER_FROM_DAYS,
};
/** From this share of the page on, a bar has room for all its words. */
const ROOMY_SHARE = 0.8;

const percent = (share: number) => `${Math.round(share * 1_000) / 10}%`;

/** The plans with what each costs a day, in whole dong. */
function dayPrices(model: PublicBikeModel): { key: BarKey; vnd: number; dayVnd: number }[] {
  return offeredPlans(model).flatMap(({ key, vnd }) =>
    key === 'hour' ? [] : [{ key, vnd, dayVnd: Math.round(vnd / DAYS[key]) }],
  );
}

/** Each longer plan costs less a day than the one before it, from the day's own price on. */
function getsCheaper(plans: ReturnType<typeof dayPrices>): boolean {
  return (
    plans.length > 1 &&
    plans[0]?.key === 'day' &&
    plans.every(({ dayVnd }, index) => dayVnd < (plans[index - 1]?.dayVnd ?? Infinity))
  );
}

/** The prices' words; no bars when the shop has none to show. */
export function usePriceBars({ model, locale, rates, now }: PriceBarsProps) {
  const t = useTranslations('bikes');
  const plans = dayPrices(model);
  const dearest = Math.max(...plans.map(({ dayVnd }) => dayVnd));
  const { depositVnd, hourVnd } = model;
  return {
    // A promise the prices do not keep is not made.
    title: getsCheaper(plans) ? t('rates.longer') : t('plansHeading'),
    bars: plans.map(({ key, vnd, dayVnd }): PriceBar => ({
      key,
      name: t(`rates.${key}`),
      price: formatVnd(vnd),
      perDay: key === 'day' ? null : t('rates.perDay', { price: formatVnd(dayVnd) }),
      estimate: formatEstimate(vnd, locale, rates, now),
      share: percent(dayVnd / dearest),
      full: dayVnd === dearest,
      inside: dayVnd / dearest > ROOMY_SHARE,
    })),
    notes: {
      deposit: depositVnd > 0 ? 'some' : 'none',
      depositPrice: formatVnd(depositVnd),
      hour: hourVnd > 0 ? 'some' : 'none',
      hourPrice: formatVnd(hourVnd),
    },
  };
}
