import type { TechnicalStatus, Vehicle } from '@motorent/contracts/fleet';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { fleetApi } from '../api/fleet-api';
import { putVehicle } from './fleet-query';

/** The maintenance switch staff may use (spec §6.3.4); the owner has it too. */
export function useTechnicalStatus(vehicle: Vehicle) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (status: TechnicalStatus) => fleetApi.setTechnicalStatus(vehicle.id, status),
    onSuccess: (saved) => putVehicle(queryClient, saved),
    onError: (error) => toast.show(errorMessage(t, error), 'error'),
  });
  const status = (mutation.isPending ? mutation.variables : undefined) ?? vehicle.technicalStatus;
  return {
    inMaintenance: status === 'IN_MAINTENANCE',
    isSaving: mutation.isPending,
    setInMaintenance: (on: boolean) => mutation.mutate(on ? 'IN_MAINTENANCE' : 'AVAILABLE'),
  };
}
