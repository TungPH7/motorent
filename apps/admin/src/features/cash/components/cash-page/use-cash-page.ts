import { useFormatter } from 'use-intl';
import { useSession } from '~/features/auth/model/use-session';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { errorMessage } from '~/lib/http/error-message';
import { useCashPeriod, useDepositsHeld } from '../../model/cash-query';

const FOREIGN_DIGITS = 2;

/** Tiền cuối ngày (ADM-CASH01): my drawer since my last closing, and the shop's deposits. */
export function useCashPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const { user } = useSession();
  const period = useCashPeriod();
  const held = useDepositsHeld();
  return {
    isOwner: user?.role === 'OWNER',
    period: period.data,
    held: held.data,
    isLoading: period.isPending,
    errorText: period.isError ? errorMessage(t, period.error) : null,
    retry: () => void period.refetch(),
    vnd: (amount: number) => t('common.vnd', { amount }),
    foreign: (amount: string) =>
      format.number(Number(amount), {
        minimumFractionDigits: FOREIGN_DIGITS,
        maximumFractionDigits: FOREIGN_DIGITS,
      }),
    when: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
  };
}
