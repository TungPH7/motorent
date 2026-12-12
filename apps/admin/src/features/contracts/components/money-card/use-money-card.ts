import type { Contract } from '@motorent/contracts/contracts';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';

type Payment = Contract['payments'][number];
type Movement = Contract['depositMovements'][number];

/** The words of the money card: each payment and deposit movement by its kind and method. */
export function useMoneyCard() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  return {
    at: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    paymentLabel: (payment: Payment) => {
      const words = {
        category: t(`contracts.categories.${payment.category}`),
        method: t(`contracts.ledgerMethods.${payment.method}`),
      };
      // Money given back, or a mistyped payment taken back, is a negative payment (§6.3.4).
      return payment.amountVnd < 0
        ? t('contracts.page.givenBack', words)
        : t('contracts.page.paymentOf', words);
    },
    movementLabel: (movement: Movement) =>
      t('contracts.page.movement', {
        kind: movement.kind,
        method: t(`contracts.methods.${movement.method}`),
      }),
    methodLabel: (method: Contract['deposit']['method']) => t(`contracts.methods.${method}`),
  };
}
