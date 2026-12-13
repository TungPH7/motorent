import type { Contract } from '@motorent/contracts/contracts';
import { useState } from 'react';
import { useParams } from 'react-router';
import { useFormatter } from 'use-intl';
import { useSession } from '~/features/auth/model/use-session';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';
import { useContract } from '../../model/contracts-query';

/** ADM-RENT02: one contract, its photos and money, and what staff do with it after handover. */
export function useContractPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const { id } = useParams();
  const query = useContract(id);
  const [paying, setPaying] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const notFound = query.error instanceof ApiError && query.error.status === 404;
  const { user } = useSession();
  return {
    riders: ({ drivers }: Contract) => format.list(drivers.map((driver) => driver.fullName)),
    /** The owner reads the history of the contract in the log. */
    isOwner: user?.role === 'OWNER',
    contract: query.data,
    /** Under way: addenda, a return and corrections are open; a returned rental is read only. */
    active: query.data?.status === 'ACTIVE',
    isLoading: query.isPending,
    notFound,
    errorText: query.isError && !notFound ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    period: (contract: Contract) =>
      format.dateTimeRange(
        new Date(contract.pickupAt),
        new Date(contract.returnAt),
        SHORT_DATE_TIME,
      ),
    at: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    fuelText: (contract: Contract) => t(`contracts.fuelLevels.${contract.fuelPercent}`),
    paying,
    openPayment: () => setPaying(true),
    closePayment: () => setPaying(false),
    correcting,
    startCorrection: () => setCorrecting(true),
    stopCorrection: () => setCorrecting(false),
  };
}
