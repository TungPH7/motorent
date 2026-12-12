import { useMemo } from 'react';
import { useSession } from '~/features/auth/model/use-session';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useLocations } from '~/lib/locations/use-locations';
import { useFleet } from '../../model/fleet-query';
import { groupFleet } from '../../model/group-fleet';

/** Location names are only worth showing once the shop has two locations in use (spec §6.3.1). */
export const LOCATIONS_SHOWN_FROM = 2;

export function useFleetPage() {
  const t = useDynamicTranslations();
  const { user } = useSession();
  const fleet = useFleet();
  const locations = useLocations();
  const groups = useMemo(() => (fleet.data ? groupFleet(fleet.data) : undefined), [fleet.data]);
  const locationNames = useMemo(() => {
    const all = locations.data?.data ?? [];
    if (all.filter((location) => location.isActive).length < LOCATIONS_SHOWN_FROM) return null;
    return new Map(all.map((location) => [location.id, location.name]));
  }, [locations.data]);
  return {
    isOwner: user?.role === 'OWNER',
    groups,
    /** id → name, or null while there is only one location in use. */
    locationNames,
    isLoading: fleet.isPending,
    errorText: fleet.isError ? errorMessage(t, fleet.error) : null,
    retry: () => void fleet.refetch(),
  };
}
