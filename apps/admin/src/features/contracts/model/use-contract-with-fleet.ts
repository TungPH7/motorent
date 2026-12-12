import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useFleet } from '~/lib/fleet/fleet-query';
import { errorMessage } from '~/lib/http/error-message';
import { useContract } from './contracts-query';

/** An addendum or return page: its contract and the fleet (prices, bikes), once both are in. */
export function useContractWithFleet(id: string | undefined) {
  const t = useDynamicTranslations();
  const contract = useContract(id);
  const fleet = useFleet();
  const failed = [contract, fleet].find((query) => query.isError);
  const ready = contract.data && fleet.data ? { contract: contract.data, fleet: fleet.data } : null;
  return {
    ready,
    /** A returned contract takes no more addenda, nor a second return. */
    closed: ready !== null && ready.contract.status !== 'ACTIVE',
    errorText: failed ? errorMessage(t, failed.error) : null,
    isLoading: ready === null && !failed,
    retry: () => {
      void contract.refetch();
      void fleet.refetch();
    },
  };
}
