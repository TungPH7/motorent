import { useParams, useSearchParams } from 'react-router';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useFleet } from '~/lib/fleet/fleet-query';
import { errorMessage } from '~/lib/http/error-message';
import { useShopSettings } from '~/lib/settings/settings-query';
import { useHold } from '../../model/holds-query';

/** /holds/new (the calendar sends `?vehicleId=&date=`) or /holds/:id, once fleet and settings are in. */
export function useHoldFormPage() {
  const t = useDynamicTranslations();
  const { id } = useParams();
  const [params] = useSearchParams();
  const hold = useHold(id);
  const fleet = useFleet();
  const settings = useShopSettings();
  const failed = [hold, fleet, settings].find((query) => query.isError);
  const ready =
    fleet.data && settings.data && (id === undefined || hold.data)
      ? { fleet: fleet.data, settings: settings.data, hold: hold.data }
      : null;
  return {
    hold: hold.data,
    ready,
    defaults: { vehicleId: params.get('vehicleId'), date: params.get('date') },
    errorText: failed ? errorMessage(t, failed.error) : null,
    isLoading: ready === null && !failed,
    retry: () => {
      void fleet.refetch();
      void settings.refetch();
      if (id !== undefined) void hold.refetch();
    },
  };
}
