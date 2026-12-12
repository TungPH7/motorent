import type { Contract } from '@motorent/contracts/contracts';
import { useParams } from 'react-router';
import { useFormatter } from 'use-intl';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { useContractWithFleet } from '../../model/use-contract-with-fleet';

/** /contracts/:id/extend: the contract and the fleet's prices, once both are in. */
export function useExtensionPage() {
  const { id } = useParams();
  const format = useFormatter();
  return {
    ...useContractWithFleet(id),
    id: id ?? '',
    currentReturn: (contract: Contract) =>
      format.dateTime(new Date(contract.returnAt), SHORT_DATE_TIME),
  };
}
