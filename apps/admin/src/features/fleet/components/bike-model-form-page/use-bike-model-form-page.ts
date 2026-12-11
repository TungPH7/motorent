import { useParams } from 'react-router';
import { useFleet } from '../../model/fleet-query';

/** /fleet/models/new adds a model; /fleet/models/:id edits one from the cached fleet. */
export function useBikeModelFormPage() {
  const { id } = useParams();
  const fleet = useFleet();
  return {
    mode: id === undefined ? ('create' as const) : ('edit' as const),
    model: id === undefined ? undefined : fleet.data?.bikeModels.find((model) => model.id === id),
    isLoading: id !== undefined && fleet.isPending,
  };
}
