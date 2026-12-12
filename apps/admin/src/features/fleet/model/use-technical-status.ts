import type { TechnicalStatus, Vehicle } from '@motorent/contracts/fleet';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { fleetApi } from '~/lib/fleet/fleet-api';
import { putVehicle } from '~/lib/fleet/fleet-query';

/** The maintenance switch staff may use (spec §6.3.4); the owner has it too. */
export function useTechnicalStatus(vehicle: Vehicle) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  // Set in the tap itself: the mutation turns pending a tick later, and until then the switch
  // would snap back to the saved state.
  const [requested, setRequested] = useState<TechnicalStatus | null>(null);
  const mutation = useMutation({
    mutationFn: (status: TechnicalStatus) => fleetApi.setTechnicalStatus(vehicle.id, status),
    onSuccess: (saved) => putVehicle(queryClient, saved),
    onError: (error) => toast.show(errorMessage(t, error), 'error'),
    onSettled: () => setRequested(null),
  });
  const status = requested ?? vehicle.technicalStatus;
  return {
    inMaintenance: status === 'IN_MAINTENANCE',
    isSaving: requested !== null,
    setInMaintenance: (on: boolean) => {
      const next: TechnicalStatus = on ? 'IN_MAINTENANCE' : 'AVAILABLE';
      setRequested(next);
      mutation.mutate(next);
    },
  };
}
