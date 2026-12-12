import { useSearchParams } from 'react-router';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useFleet } from '~/lib/fleet/fleet-query';
import { useHold } from '~/lib/holds/holds-query';
import { errorMessage } from '~/lib/http/error-message';
import { useShopSettings } from '~/lib/settings/settings-query';
import { useContract } from '../../model/contracts-query';

/**
 * /contracts/new: from a hold (`?holdId=`), as another bike for the guest of a contract
 * (`?fromContract=`), or blank; once the fleet, the settings and that start are in.
 */
export function useContractFormPage() {
  const t = useDynamicTranslations();
  const [params] = useSearchParams();
  const holdId = params.get('holdId') ?? undefined;
  const fromId = params.get('fromContract') ?? undefined;
  const hold = useHold(holdId);
  const from = useContract(fromId);
  const fleet = useFleet();
  const settings = useShopSettings();
  const failed = [hold, from, fleet, settings].find((query) => query.isError);
  const ready =
    fleet.data &&
    settings.data &&
    (holdId === undefined || hold.data) &&
    (fromId === undefined || from.data)
      ? {
          fleet: fleet.data,
          settings: settings.data,
          start: { hold: hold.data, sameGuestAs: from.data },
        }
      : null;
  return {
    ready,
    formKey: holdId ?? fromId ?? 'new',
    /** A cancelled or converted hold cannot become a contract (again). */
    holdClosed: hold.data !== undefined && hold.data.status !== 'HELD',
    errorText: failed ? errorMessage(t, failed.error) : null,
    isLoading: ready === null && !failed,
    retry: () => {
      void fleet.refetch();
      void settings.refetch();
      if (holdId !== undefined) void hold.refetch();
      if (fromId !== undefined) void from.refetch();
    },
  };
}
