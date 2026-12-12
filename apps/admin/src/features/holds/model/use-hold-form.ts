import type { FleetResponse } from '@motorent/contracts/fleet';
import type { CreateHoldRequest, Hold } from '@motorent/contracts/holds';
import type { ShopSettings } from '@motorent/contracts/settings';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';
import { holdsApi } from '~/lib/holds/holds-api';
import {
  holdFormSchema,
  holdFormValues,
  vehicleChoices,
  type HoldFormValues,
  type NewHoldDefaults,
  type PendingClash,
} from './hold-form-values';
import { putHold } from '~/lib/holds/holds-query';

export type HoldForm = UseFormReturn<HoldFormValues, unknown, CreateHoldRequest>;

/**
 * ADM-HOLD02: holds a bike (`hold` undefined) or changes a hold. Before saving it asks the api for
 * clashes; with one, staff choose "hold anyway" (saved with the clash acknowledged) or "change it".
 */
export function useHoldForm(
  hold: Hold | undefined,
  fleet: FleetResponse,
  settings: ShopSettings,
  defaults: NewHoldDefaults,
) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [vehicles] = useState(() => vehicleChoices(fleet, hold));
  const [initial] = useState(() => holdFormValues(hold, vehicles, settings, defaults, new Date()));
  const [clash, setClash] = useState<PendingClash | null>(null);
  const form: HoldForm = useForm({
    resolver: formResolver<HoldFormValues, CreateHoldRequest>(holdFormSchema),
    defaultValues: initial,
  });
  const mutation = useMutation({
    mutationFn: (body: CreateHoldRequest) =>
      hold ? holdsApi.update(hold.id, body) : holdsApi.create(body),
  });

  // A clash is about the values it was checked with: once staff change any, they save (and the
  // api checks) again, so "hold anyway" never saves values other than those on screen.
  useEffect(
    () => form.subscribe({ formState: { values: true }, callback: () => setClash(null) }),
    [form],
  );

  /** Asks for clashes; returns true when there were some (and shows them). */
  const showClashes = async (body: CreateHoldRequest): Promise<boolean> => {
    const { conflicts } = await holdsApi.check({
      vehicleId: body.vehicleId,
      pickupAt: body.pickupAt,
      returnAt: body.returnAt,
      holdId: hold?.id ?? null,
    });
    if (conflicts.length === 0) return false;
    setClash({ body, conflicts });
    return true;
  };

  const fail = (error: unknown) => {
    // The cited estimate no longer fits the hold (its vehicle moved to another location): drop
    // it, so the next save keeps the km on screen; the message under the button says why.
    if (
      error instanceof ApiError &&
      error.fieldErrors.some((fieldError) => fieldError.field === 'delivery.estimateId')
    ) {
      form.setValue('delivery.estimateId', null);
      form.setValue('delivery.routedMeters', null);
    }
    if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
  };

  const save = async (body: CreateHoldRequest) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putHold(queryClient, saved);
      toast.show(
        t(hold ? 'holds.saved' : 'holds.created', { name: saved.customer.fullName }),
        'info',
      );
      await navigate('/holds');
    } catch (error) {
      // Someone held the bike since the check: show what it clashes with now.
      if (error instanceof ApiError && error.code === 'SCHEDULE_CONFLICT') {
        if (await showClashes(body).catch(() => false)) return;
      }
      fail(error);
    }
  };

  const onSubmit = form.handleSubmit(async (body) => {
    setClash(null);
    try {
      if (await showClashes(body)) return;
    } catch (error) {
      fail(error);
      return;
    }
    await save(body);
  });

  const holdAnyway = async () => {
    if (!clash) return;
    const body = { ...clash.body, acknowledgeConflicts: true };
    setClash(null);
    await save(body);
  };

  return {
    form,
    vehicles,
    bikeModels: fleet.bikeModels,
    onSubmit,
    clash,
    holdAnyway,
    revise: () => setClash(null),
    isSubmitting: form.formState.isSubmitting || mutation.isPending,
  };
}
