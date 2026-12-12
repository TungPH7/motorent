import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';

/** Foreign cash is counted to the cent. */
const FOREIGN_DIGITS = 2;

/** How the cash pages write money and times. */
export function useCashFormat() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const vnd = (amount: number) => t('common.vnd', { amount });
  return {
    vnd,
    when: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    /** A foreign amount with its currency and what it was taken as. */
    foreign: (cash: { currency: string; amount: string; countedAsVnd: number }) =>
      t('cash.foreign', {
        amount: format.number(Number(cash.amount), {
          minimumFractionDigits: FOREIGN_DIGITS,
          maximumFractionDigits: FOREIGN_DIGITS,
        }),
        currency: cash.currency,
        vnd: vnd(cash.countedAsVnd),
      }),
  };
}
