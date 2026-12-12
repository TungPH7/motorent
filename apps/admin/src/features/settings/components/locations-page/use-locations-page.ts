import type { Location } from '@motorent/contracts/locations';
import { useState } from 'react';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { locationsApi } from '~/lib/locations/locations-api';
import { LOCATIONS_QUERY_KEY, useLocations } from '~/lib/locations/use-locations';
import { useActiveToggle } from '~/lib/query/use-active-toggle';

export function useLocationsPage() {
  const t = useDynamicTranslations();
  const query = useLocations();
  const [editingId, setEditingId] = useState<string | null>(null);
  const active = useActiveToggle<Location>(LOCATIONS_QUERY_KEY, (location, isActive) =>
    locationsApi.update(location.id, { name: location.name, address: location.address, isActive }),
  );
  return {
    locations: query.data?.data,
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    active,
    editingId,
    startEditing: setEditingId,
    stopEditing: () => setEditingId(null),
  };
}
