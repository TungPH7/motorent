import {
  licenseCovers,
  swapVehicleRequestSchema,
  type Contract,
  type SwapVehicleRequest,
} from '@motorent/contracts/contracts';
import type { FleetResponse } from '@motorent/contracts/fleet';
import type { ScheduleConflict } from '@motorent/contracts/holds';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { renameFieldErrors } from '~/lib/forms/rename-field-errors';
import { useFollowing } from '~/lib/forms/use-following';
import { holdsApi } from '~/lib/holds/holds-api';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';
import { fromShopInput, toShopInput } from '~/lib/time/shop-time';
import { contractsApi } from '../api/contracts-api';
import { putContract } from './contracts-query';

const MS_PER_MINUTE = 60_000;
/** A full tank or battery: what a bike handed over usually has. */
const FULL_PERCENT = 100;

export interface SwapFormValues {
  /** Made once with the form: a save sent again after a lost answer is the same addendum. */
  requestId: string;
  toVehicleId: string;
  swappedAt: string | null;
  fromOdometerKm: number | null;
  fromFuelPercent: number;
  toOdometerKm: number | null;
  toFuelPercent: number;
  reason: string;
  sendOldToMaintenance: boolean;
  unlicensedAcknowledged: boolean;
}

export type SwapForm = UseFormReturn<SwapFormValues, unknown, SwapVehicleRequest>;

const swapFormSchema = z
  .object({
    requestId: z.string(),
    toVehicleId: z.string(),
    swappedAt: z.string(),
    fromOdometerKm: z.number().int().min(0),
    fromFuelPercent: z.number().int(),
    toOdometerKm: z.number().int().min(0),
    toFuelPercent: z.number().int(),
    reason: z.string(),
    sendOldToMaintenance: z.boolean(),
    unlicensedAcknowledged: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.toVehicleId === '') {
      ctx.addIssue({ code: 'custom', path: ['toVehicleId'], params: { key: 'required' } });
    }
  })
  .transform((values): SwapVehicleRequest => ({ ...values, acknowledgeConflicts: false }))
  .pipe(swapVehicleRequestSchema);

/** A save waiting for staff to say "swap anyway" or "change it". */
interface PendingClash {
  body: SwapVehicleRequest;
  conflicts: ScheduleConflict[];
}

/** Now, to the minute, as a time field holds it: a swap is entered as it happens. */
function nowToTheMinute(): string {
  const now = new Date().toISOString();
  return fromShopInput(toShopInput(now)) ?? now;
}

/** The fuel the guest has now: from the last swap, or from the handover. */
function fuelNow(contract: Contract): number {
  return contract.swaps.at(-1)?.toFuelPercent ?? contract.fuelPercent;
}

/**
 * ADM-RENT05: a bike swap addendum. The new bike is any bike in use but the guest's; it is checked
 * for clashes from the swap to the return; a rider short of its model's licence needs the signed
 * undertaking. The money stays as it was.
 */
export function useSwapForm(contract: Contract, fleet: FleetResponse) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [clash, setClash] = useState<PendingClash | null>(null);
  // "Now" for a late rental's end, as of when the form opened: the addendum is written now.
  const [openedAt] = useState(() => Date.now());
  const [initial] = useState<SwapFormValues>(() => ({
    requestId: crypto.randomUUID(),
    toVehicleId: '',
    swappedAt: nowToTheMinute(),
    fromOdometerKm: null,
    fromFuelPercent: fuelNow(contract),
    toOdometerKm: null,
    toFuelPercent: FULL_PERCENT,
    reason: '',
    sendOldToMaintenance: true,
    unlicensedAcknowledged: false,
  }));
  const form: SwapForm = useForm({
    resolver: formResolver<SwapFormValues, SwapVehicleRequest>(swapFormSchema),
    defaultValues: initial,
  });
  const mutation = useMutation({
    mutationFn: (body: SwapVehicleRequest) => contractsApi.swap(contract.id, body),
  });
  const [toVehicleId, fromFuel, toFuel] = useWatch({
    control: form.control,
    name: ['toVehicleId', 'fromFuelPercent', 'toFuelPercent'],
  });
  const vehicles = fleet.vehicles.filter(
    (vehicle) => vehicle.isActive && vehicle.id !== contract.vehicle.id,
  );
  const modelOf = (vehicleId: string) => {
    const vehicle = fleet.vehicles.find((item) => item.id === vehicleId);
    return fleet.bikeModels.find((item) => item.id === vehicle?.bikeModelId);
  };
  const target = vehicles.find((vehicle) => vehicle.id === toVehicleId);
  const newModel = modelOf(toVehicleId);
  const oldModel = modelOf(contract.vehicle.id);
  const lacking =
    newModel === undefined
      ? []
      : contract.drivers.filter(
          (driver) => !licenseCovers(driver.licenseClass, newModel.licenseClass),
        );

  const follow = useFollowing(form);
  const targetKm = target?.odometerKm;
  useEffect(() => follow('toOdometerKm', targetKm), [follow, targetKm]);
  // A clash is about the values it was checked with: a change means saving (and checking) again.
  useEffect(
    () => form.subscribe({ formState: { values: true }, callback: () => setClash(null) }),
    [form],
  );

  const checkFields = () => toast.show(t('common.checkFields'), 'error');
  const fail = (error: unknown) => {
    if (applyServerErrors(form, renameFieldErrors(error, {}), t)) checkFields();
    else toast.show(errorMessage(t, error), 'error');
  };

  const showClashes = async (body: SwapVehicleRequest): Promise<boolean> => {
    // The new bike is busy from the swap to the return, or to now while the rental is late.
    const until = Math.max(
      Date.parse(contract.returnAt),
      openedAt,
      Date.parse(body.swappedAt) + MS_PER_MINUTE,
    );
    const { conflicts } = await holdsApi.check({
      vehicleId: body.toVehicleId,
      pickupAt: body.swappedAt,
      returnAt: new Date(until).toISOString(),
      holdId: null,
      contractId: contract.id,
    });
    if (conflicts.length === 0) return false;
    setClash({ body, conflicts });
    return true;
  };

  const save = async (body: SwapVehicleRequest) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putContract(queryClient, saved);
      toast.show(t('contracts.swap.saved', { plate: target?.plate ?? '' }), 'info');
      await navigate(`/contracts/${contract.id}`);
    } catch (error) {
      // Someone took the bike since the check: show what it clashes with now.
      if (error instanceof ApiError && error.code === 'SCHEDULE_CONFLICT') {
        if (await showClashes(body).catch(() => false)) return;
      }
      fail(error);
    }
  };

  const onSubmit = form.handleSubmit(async (body) => {
    setClash(null);
    if (lacking.length > 0 && !body.unlicensedAcknowledged) {
      form.setError('unlicensedAcknowledged', {
        type: 'manual',
        message: t('contracts.unlicensedRequired'),
      });
      checkFields();
      return;
    }
    try {
      if (await showClashes(body)) return;
    } catch (error) {
      fail(error);
      return;
    }
    await save(body);
  }, checkFields);

  const saveAnyway = async () => {
    if (!clash) return;
    const body = { ...clash.body, acknowledgeConflicts: true };
    setClash(null);
    await save(body);
  };

  const fuelLabelOf = (electric: boolean) => t(electric ? 'contracts.battery' : 'contracts.fuel');
  return {
    form,
    vehicles: vehicles.map((vehicle) => ({
      id: vehicle.id,
      label: t('contracts.swap.vehicleOption', {
        plate: vehicle.plate,
        model: modelOf(vehicle.id)?.name ?? '',
      }),
    })),
    newModel,
    lacking,
    oldFuelLabel: fuelLabelOf(oldModel?.type === 'ELECTRIC'),
    newFuelLabel: fuelLabelOf(newModel?.type === 'ELECTRIC'),
    fuelText: {
      from: t(`contracts.fuelLevels.${fromFuel}`),
      to: t(`contracts.fuelLevels.${toFuel}`),
    },
    onSubmit,
    clash,
    saveAnyway,
    revise: () => setClash(null),
    isSubmitting: mutation.isPending,
  };
}
