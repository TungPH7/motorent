import { useState } from 'react';
import { useSession } from '~/features/auth/model/use-session';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useUserOptions } from '~/lib/users/users-query';
import { useCashPeriod, useDepositsHeld } from '../../model/cash-query';
import { useCashFormat } from '../../model/use-cash-format';

/**
 * Tiền cuối ngày (ADM-CASH01): my drawer since my last closing, and the shop's deposits. The owner
 * can open someone else's drawer, to close it for a person who cannot (gone, or away).
 */
export function useCashPage() {
  const t = useDynamicTranslations();
  const { user } = useSession();
  const isOwner = user?.role === 'OWNER';
  const [whose, setWhose] = useState('');
  const people = useUserOptions(isOwner);
  const userId = whose === '' || whose === user?.id ? undefined : whose;
  const period = useCashPeriod(userId);
  const held = useDepositsHeld();
  return {
    isOwner,
    whose: whose === '' ? (user?.id ?? '') : whose,
    setWhose,
    /** Set when the owner looks at someone else's drawer. */
    userId,
    people: (people.data?.data ?? []).map((person) => ({
      id: person.id,
      name: person.displayName,
    })),
    period: period.data,
    held: held.data,
    isLoading: period.isPending,
    errorText: period.isError ? errorMessage(t, period.error) : null,
    retry: () => void period.refetch(),
    ...useCashFormat(),
  };
}
