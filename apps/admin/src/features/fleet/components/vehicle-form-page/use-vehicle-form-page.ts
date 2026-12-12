import { useMemo } from 'react';
import { useParams } from 'react-router';
import { useSession } from '~/features/auth/model/use-session';
import { useLocations } from '~/lib/locations/use-locations';
import { useFleet } from '../../model/fleet-query';
import { choicesFor, type VehicleFormChoices } from '../../model/use-vehicle-form';

/**
 * /fleet/vehicles/new adds a vehicle (owner); /fleet/vehicles/:id edits one (owner) or shows it with
 * the maintenance switch (staff).
 */
export function useVehicleFormPage() {
  const { id } = useParams();
  const { user } = useSession();
  const fleet = useFleet();
  const locations = useLocations();
  const vehicle =
    id === undefined ? undefined : fleet.data?.vehicles.find((item) => item.id === id);
  const choices = useMemo<VehicleFormChoices | undefined>(() => {
    if (!fleet.data || !locations.data) return undefined;
    return {
      models: choicesFor(fleet.data.bikeModels, vehicle?.bikeModelId),
      locations: choicesFor(locations.data.data, vehicle?.locationId),
    };
  }, [fleet.data, locations.data, vehicle]);
  return {
    mode: id === undefined ? ('create' as const) : ('edit' as const),
    isOwner: user?.role === 'OWNER',
    vehicle,
    model: fleet.data?.bikeModels.find((item) => item.id === vehicle?.bikeModelId),
    location: locations.data?.data.find((item) => item.id === vehicle?.locationId),
    choices,
    isLoading: fleet.isPending || locations.isPending,
  };
}
