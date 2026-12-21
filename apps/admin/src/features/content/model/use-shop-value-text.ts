import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import type { OpeningHours } from '@motorent/contracts/settings';
import type { ShopValue, ShopValueChoice, ShopValueKey } from '@motorent/contracts/shop-values';
import { useDynamicTranslations, type DynamicTranslate } from '~/i18n/use-dynamic-translations';

/** Kilometres show with at most this many decimals (3 000 m is "3 km", 2 500 m is "2,5 km"). */
const DISTANCE_KM_DECIMALS = 1;

/** Days in a row that open and close at the same hours are written as one range. */
function sameHours(a: OpeningHours[number], b: OpeningHours[number]): boolean {
  return (
    a.closed === b.closed && (a.closed || (a.opensAt === b.opensAt && a.closesAt === b.closesAt))
  );
}

function hoursText(t: DynamicTranslate, hours: OpeningHours): string {
  const runs: OpeningHours[] = [];
  for (const day of hours) {
    const run = runs.at(-1);
    const last = run?.at(-1);
    if (run !== undefined && last !== undefined && sameHours(last, day)) run.push(day);
    else runs.push([day]);
  }
  return runs
    .map((run) => {
      const first = run[0];
      const last = run.at(-1);
      if (first === undefined || last === undefined) return '';
      const from = t(`settings.weekdays.${first.day}`);
      const to = t(`settings.weekdays.${last.day}`);
      const single = run.length === 1;
      if (first.closed) {
        return single
          ? t('content.editor.shopValue.hours.closedSingle', { day: from })
          : t('content.editor.shopValue.hours.closedRange', { from, to });
      }
      const times = { opens: first.opensAt, closes: first.closesAt };
      return single
        ? t('content.editor.shopValue.hours.single', { day: from, ...times })
        : t('content.editor.shopValue.hours.range', { from, to, ...times });
    })
    .join(t('content.editor.shopValue.hours.separator'));
}

/** How the editor writes a number from A2: money, distance and opening hours, in the admin's language. */
export function useShopValueText() {
  const t = useDynamicTranslations();
  const valueText = (value: ShopValue): string => {
    switch (value.type) {
      case 'VND':
        return t('common.vnd', { amount: value.amount });
      case 'DISTANCE':
        return t('content.editor.shopValue.distance', {
          km: Number((value.meters / METERS_PER_KM).toFixed(DISTANCE_KM_DECIMALS)),
        });
      case 'OPENING_HOURS':
        return hoursText(t, value.hours);
    }
  };
  const keyLabel = (key: ShopValueKey) => t(`content.editor.shopValue.keys.${key}`);
  /** "Giá ngày · Honda Lead: 150.000 đ"; `choice` undefined when the number is not (any more) listed. */
  const chipText = (
    ref: { key: ShopValueKey },
    choice: ShopValueChoice | undefined,
    fallbackValue: string,
  ): string => {
    const label = keyLabel(ref.key);
    const value = choice === undefined ? fallbackValue : valueText(choice.value);
    return choice !== undefined && choice.modelName !== null
      ? t('content.editor.shopValue.chipModel', { label, model: choice.modelName, value })
      : t('content.editor.shopValue.chip', { label, value });
  };
  return {
    valueText,
    keyLabel,
    chipText,
    missing: t('content.editor.shopValue.missing'),
    loadingValue: t('content.editor.shopValue.loadingValue'),
  };
}
