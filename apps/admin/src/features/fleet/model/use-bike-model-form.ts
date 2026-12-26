import {
  updateBikeModelRequestSchema,
  type BikeModel,
  type UpdateBikeModelRequest,
  type VehicleType,
} from '@motorent/contracts/fleet';
import { slugify } from '@motorent/contracts/slug';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver, type WithEmptyNumbers } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { withoutKeys } from '~/lib/object/without-keys';
import { fleetApi } from '~/lib/fleet/fleet-api';
import { putBikeModel } from '~/lib/fleet/fleet-query';

export type BikeModelFormValues = WithEmptyNumbers<UpdateBikeModelRequest>;
export type BikeModelForm = UseFormReturn<BikeModelFormValues, unknown, UpdateBikeModelRequest>;

/** What a new model starts as: a scooter for an A1 licence, the shop's most common kind. */
export const NEW_BIKE_MODEL: BikeModelFormValues = {
  name: '',
  slug: '',
  type: 'SCOOTER',
  licenseClass: 'A1',
  engineCc: null,
  motorWatts: null,
  topSpeedKmh: null,
  storageLiters: null,
  seatHeightMm: null,
  weightKg: null,
  rangeKm: null,
  dayVnd: null,
  weekVnd: null,
  monthVnd: null,
  hourVnd: null,
  depositVnd: null,
  islandLandmark: null,
  isActive: true,
};

/** The specs that only one kind of vehicle has, emptied when the kind changes. */
export function specsFor(type: VehicleType): {
  engineCc: boolean;
  motorWatts: boolean;
  rangeKm: boolean;
} {
  const electric = type === 'ELECTRIC';
  return { engineCc: !electric, motorWatts: electric, rangeKm: electric };
}

/** ADM-FLEET02: adds a model (`model` undefined) or replaces one, then back to the fleet. */
export function useBikeModelForm(model: BikeModel | undefined) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const values = useMemo(
    () => (model ? withoutKeys(model, 'id', 'createdAt', 'updatedAt') : NEW_BIKE_MODEL),
    [model],
  );
  const form: BikeModelForm = useForm({
    resolver: formResolver<BikeModelFormValues, UpdateBikeModelRequest>(
      updateBikeModelRequestSchema,
    ),
    values,
  });
  const mutation = useMutation({
    mutationFn: (body: UpdateBikeModelRequest) =>
      model
        ? fleetApi.updateModel(model.id, body)
        : fleetApi.createModel(withoutKeys(body, 'isActive')),
  });

  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putBikeModel(queryClient, saved);
      toast.show(t('fleet.modelSaved', { name: saved.name }), 'info');
      await navigate('/fleet');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });

  /** A new kind keeps only the specs it has: an electric model has no cc, a fuel one no watts. */
  const changeType = (type: VehicleType) => {
    const kept = specsFor(type);
    if (!kept.engineCc) form.setValue('engineCc', null);
    if (!kept.motorWatts) form.setValue('motorWatts', null);
    if (!kept.rangeKm) form.setValue('rangeKm', null);
  };

  /**
   * A new model's slug follows its name until the owner types one. A saved model keeps its slug:
   * the site's links to it would break.
   */
  const followName = (name: string) => {
    if (!model && !form.getFieldState('slug').isDirty) form.setValue('slug', slugify(name));
  };

  return { form, onSubmit, isSubmitting: mutation.isPending, changeType, followName };
}
