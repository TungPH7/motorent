import type { BikeColor } from '@motorent/contracts/bike-colors';
import {
  createVehicleRequestSchema,
  type BikeModel,
  type Vehicle,
} from '@motorent/contracts/fleet';
import type { Location } from '@motorent/contracts/locations';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver, type WithEmptyNumbers } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { withoutKeys } from '~/lib/object/without-keys';
import { fleetApi } from '~/lib/fleet/fleet-api';
import { putVehicle } from '~/lib/fleet/fleet-query';

/**
 * Every field of a vehicle: a new one sends all but `isActive`, an edit all but `technicalStatus`,
 * which only the maintenance switch changes once the vehicle exists.
 */
const vehicleFormSchema = createVehicleRequestSchema.safeExtend({ isActive: z.boolean() });
type VehicleFormOutput = z.infer<typeof vehicleFormSchema>;

/** A date input left empty is null until it is filled; a new vehicle has no colour until chosen. */
export type VehicleFormValues = Omit<
  WithEmptyNumbers<VehicleFormOutput>,
  'purchasedOn' | 'color'
> & {
  purchasedOn: string | null;
  color: BikeColor | '';
};
export type VehicleForm = UseFormReturn<VehicleFormValues, unknown, VehicleFormOutput>;

export interface VehicleFormChoices {
  /** Models a vehicle can be put on: those in use, plus the vehicle's own if it was retired. */
  models: BikeModel[];
  /** Locations in use, plus the vehicle's own if it was retired. */
  locations: Location[];
}

/** Records in use, plus the one already chosen even if it was retired since. */
export function choicesFor<T extends { id: string; isActive: boolean }>(
  items: readonly T[],
  chosenId: string | undefined,
): T[] {
  return items.filter((item) => item.isActive || item.id === chosenId);
}

function newVehicle(choices: VehicleFormChoices): VehicleFormValues {
  return {
    plate: '',
    bikeModelId: choices.models[0]?.id ?? '',
    // The only location in use is chosen for the owner; with several, the owner picks.
    locationId: choices.locations.length === 1 ? (choices.locations[0]?.id ?? '') : '',
    color: '',
    modelYear: null,
    purchasedOn: null,
    purchaseCondition: 'NEW',
    warrantyUntil: null,
    odometerKm: null,
    technicalStatus: 'AVAILABLE',
    isActive: true,
  };
}

/** ADM-FLEET03: adds a vehicle (`vehicle` undefined) or replaces one, then back to the fleet. */
export function useVehicleForm(vehicle: Vehicle | undefined, choices: VehicleFormChoices) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const values = useMemo(
    () => (vehicle ? withoutKeys(vehicle, 'id', 'createdAt', 'updatedAt') : newVehicle(choices)),
    [vehicle, choices],
  );
  const form: VehicleForm = useForm({
    resolver: formResolver<VehicleFormValues, VehicleFormOutput>(vehicleFormSchema),
    values,
    // A status saved by the switch refreshes the vehicle; what the owner was typing stays.
    resetOptions: { keepDirtyValues: true },
  });
  const mutation = useMutation({
    mutationFn: (body: VehicleFormOutput) =>
      vehicle
        ? fleetApi.updateVehicle(vehicle.id, withoutKeys(body, 'technicalStatus'))
        : fleetApi.createVehicle(withoutKeys(body, 'isActive')),
  });

  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putVehicle(queryClient, saved);
      toast.show(t('fleet.vehicleSaved', { plate: saved.plate }), 'info');
      await navigate('/fleet');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });

  return { form, onSubmit, isSubmitting: mutation.isPending };
}
