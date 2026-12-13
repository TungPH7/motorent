import {
  PAYMENT_METHODS,
  rentDueVnd,
  returnContractRequestSchema,
  settleReturn,
  type Contract,
  type PaymentMethod,
  type ReturnCharge,
  type ReturnContractRequest,
} from '@motorent/contracts/contracts';
import { deliveryFee, MAX_DELIVERY_METERS } from '@motorent/contracts/delivery-fee';
import type { FeeItem } from '@motorent/contracts/fee-items';
import type { FleetResponse } from '@motorent/contracts/fleet';
import { holdDurationMinutes } from '@motorent/contracts/holds';
import {
  lateFee,
  MAX_RENTAL_DAYS,
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
  rentalPrice,
} from '@motorent/contracts/pricing';
import type { ShopSettings } from '@motorent/contracts/settings';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { energyLabelKey } from '~/lib/rental/energy-label';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { renameFieldErrors } from '~/lib/forms/rename-field-errors';
import { useFollowing } from '~/lib/forms/use-following';
import { errorMessage } from '~/lib/http/error-message';
import { EMPTY_DELIVERY, type RentalSlice } from '~/lib/rental/rental-form';
import { fromShopInput, toShopInput } from '~/lib/time/shop-time';
import { contractsApi } from '../api/contracts-api';
import { putContract } from './contracts-query';
import {
  checkForeignCash,
  EMPTY_PAYMENT_METHOD,
  foreignCashOf,
  PAYMENT_FIELD_OF,
  paymentMethodShape,
  type PaymentMethodValues,
} from './payment-method-values';

const MS_PER_MINUTE = 60_000;
const MAX_LATE_MINUTES = MAX_RENTAL_DAYS * MINUTES_PER_DAY;

export interface FeeLineValues {
  feeItemId: string;
  quantity: number | null;
}

export interface DamageValues {
  description: string;
  amountVnd: number | null;
}

/**
 * The return record as the paper has it (part 3). The pick-up reuses the delivery fields, so the
 * form keeps the rental slice they read (the bike and the rental's own times, unchanged).
 */
export interface ReturnFormValues extends RentalSlice, PaymentMethodValues {
  /** Made once with the form: a save sent again after a lost answer is the same return. */
  requestId: string;
  returnedAt: string | null;
  odometerKm: number | null;
  fuelPercent: number;
  helmets: number | null;
  raincoats: number | null;
  registrationCopy: boolean;
  condition: string;
  paperPickupFeeVnd: number | null;
  paperLateFeeVnd: number | null;
  feeItems: FeeLineValues[];
  damages: DamageValues[];
  refundOn: boolean;
  refundVnd: number | null;
  refundReason: string;
  adjustmentReason: string;
  depositRefundMethod: PaymentMethod;
  note: string;
}

export type ReturnForm = UseFormReturn<ReturnFormValues, unknown, ReturnContractRequest>;

/** The request's names of the fields that the form names otherwise. */
const FORM_FIELD_OF: Record<string, string> = {
  ...PAYMENT_FIELD_OF,
  'itemsBack.helmets': 'helmets',
  'itemsBack.raincoats': 'raincoats',
  'itemsBack.registrationCopy': 'registrationCopy',
  'pickup.address': 'delivery.address',
  'pickup.distanceMeters': 'delivery.distanceMeters',
  'pickup.estimateId': 'delivery.estimateId',
  'rentRefund.amountVnd': 'refundVnd',
  'rentRefund.reason': 'refundReason',
};

const returnFormSchema = z
  .object({
    requestId: z.string(),
    returnedAt: z.string(),
    odometerKm: z.number().int().min(0),
    fuelPercent: z.number().int(),
    helmets: z.number().int().min(0),
    raincoats: z.number().int().min(0),
    registrationCopy: z.boolean(),
    condition: z.string(),
    deliveryOn: z.boolean(),
    delivery: z.object({
      address: z.string(),
      distanceMeters: z.number().nullable(),
      estimateId: z.string().nullable(),
    }),
    paperPickupFeeVnd: z.number().int().min(0),
    paperLateFeeVnd: z.number().int().min(0),
    feeItems: z.array(z.object({ feeItemId: z.string(), quantity: z.number().int() })),
    damages: z.array(z.object({ description: z.string(), amountVnd: z.number().int() })),
    refundOn: z.boolean(),
    refundVnd: z.number().nullable(),
    refundReason: z.string(),
    adjustmentReason: z.string(),
    depositRefundMethod: z.enum(PAYMENT_METHODS),
    note: z.string(),
    ...paymentMethodShape,
  })
  .superRefine((values, ctx) => {
    const issue = (path: (string | number)[], key: string) =>
      ctx.addIssue({ code: 'custom', path, params: { key } });
    values.feeItems.forEach((line, index) => {
      if (line.feeItemId === '') issue(['feeItems', index, 'feeItemId'], 'required');
    });
    if (values.refundOn) {
      if (values.refundVnd === null || values.refundVnd <= 0) issue(['refundVnd'], 'required');
      if (values.refundReason.trim() === '') issue(['refundReason'], 'reasonRequired');
    }
    checkForeignCash(values, ctx);
  })
  .transform((values) => ({
    requestId: values.requestId,
    returnedAt: values.returnedAt,
    odometerKm: values.odometerKm,
    fuelPercent: values.fuelPercent,
    itemsBack: {
      helmets: values.helmets,
      raincoats: values.raincoats,
      registrationCopy: values.registrationCopy,
    },
    condition: values.condition,
    pickup: values.deliveryOn
      ? {
          address: values.delivery.address,
          distanceMeters: values.delivery.distanceMeters,
          estimateId: values.delivery.estimateId,
        }
      : null,
    paperPickupFeeVnd: values.deliveryOn ? values.paperPickupFeeVnd : 0,
    paperLateFeeVnd: values.paperLateFeeVnd,
    adjustmentReason: values.adjustmentReason,
    feeItems: values.feeItems,
    damages: values.damages,
    rentRefund: values.refundOn
      ? { amountVnd: values.refundVnd ?? 0, reason: values.refundReason }
      : null,
    depositRefundMethod: values.depositRefundMethod,
    payment: { method: values.method, foreignCash: foreignCashOf(values) },
    note: values.note,
  }))
  .pipe(returnContractRequestSchema);

/** Now, to the minute, as a time field holds it: a return is entered as the bike comes back. */
function nowToTheMinute(): string {
  const now = new Date().toISOString();
  return fromShopInput(toShopInput(now)) ?? now;
}

/** The fuel the guest was handed: at the last swap, or at the handover. */
function fuelHandedOver(contract: Contract): number {
  return contract.swaps.at(-1)?.toFuelPercent ?? contract.fuelPercent;
}

function minutesBetween(from: string, to: string): number {
  return Math.floor((Date.parse(to) - Date.parse(from)) / MS_PER_MINUTE);
}

/** What the shop charges at a return, in the deposit's order (§6.3.2). */
export interface ReturnFigures {
  lateMinutes: number;
  listedLateFeeVnd: number;
  listedPickupFeeVnd: number;
  rentOwingVnd: number;
  chargesVnd: number;
  settlement: ReturnType<typeof settleReturn>;
}

const positive = (category: ReturnCharge['category'], amountVnd: number | null | undefined) =>
  amountVnd !== null && amountVnd !== undefined && amountVnd > 0
    ? [{ category, amountVnd, note: '' }]
    : [];

/**
 * ADM-RENT06: the return record. The late fee is priced by the model the rental keeps, the pick-up
 * by the delivery rule; every charge comes out of the deposit first and the page shows the
 * settlement as staff type, worked out as the api will.
 */
export function useReturnForm(
  contract: Contract,
  fleet: FleetResponse,
  settings: ShopSettings,
  feeTable: readonly FeeItem[],
) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const vehicle = fleet.vehicles.find((item) => item.id === contract.vehicle.id);
  const model = fleet.bikeModels.find((item) => item.id === contract.pricedModelId);
  const [initial] = useState<ReturnFormValues>(() => ({
    requestId: crypto.randomUUID(),
    vehicleId: contract.vehicle.id,
    pickupAt: contract.pickupAt,
    returnAt: contract.returnAt,
    deliveryOn: false,
    delivery: EMPTY_DELIVERY,
    returnedAt: nowToTheMinute(),
    odometerKm: null,
    fuelPercent: fuelHandedOver(contract),
    helmets: contract.itemsGiven.helmets,
    raincoats: contract.itemsGiven.raincoats,
    registrationCopy: contract.itemsGiven.registrationCopy,
    condition: '',
    paperPickupFeeVnd: null,
    paperLateFeeVnd: null,
    feeItems: [],
    damages: [],
    refundOn: false,
    refundVnd: null,
    refundReason: '',
    adjustmentReason: '',
    depositRefundMethod: 'CASH',
    note: '',
    ...EMPTY_PAYMENT_METHOD,
  }));
  const form: ReturnForm = useForm({
    resolver: formResolver<ReturnFormValues, ReturnContractRequest>(
      returnFormSchema,
      FORM_FIELD_OF,
    ),
    defaultValues: initial,
  });
  const mutation = useMutation({
    mutationFn: (body: ReturnContractRequest) => contractsApi.returnContract(contract.id, body),
  });
  const values = useWatch({ control: form.control });

  const figures = ((): ReturnFigures => {
    const returnedAt = values.returnedAt ?? null;
    const duration = holdDurationMinutes(contract.pickupAt, contract.returnAt);
    const lateMinutes =
      returnedAt === null ? 0 : Math.max(0, minutesBetween(contract.returnAt, returnedAt));
    const listedLateFeeVnd =
      model === undefined
        ? 0
        : lateFee(
            model,
            Math.min(rentalPrice(model, duration).days, MAX_RENTAL_DAYS),
            Math.min(lateMinutes, MAX_LATE_MINUTES),
          );
    const distance = values.delivery?.distanceMeters ?? null;
    const listedPickupFeeVnd =
      values.deliveryOn === true && distance !== null && distance <= MAX_DELIVERY_METERS
        ? deliveryFee(settings.delivery, Math.max(0, Math.round(distance)))
        : 0;
    const rentOwingVnd =
      returnedAt === null
        ? 0
        : Math.max(
            0,
            rentDueVnd(
              contract.paperRentVnd,
              duration,
              minutesBetween(contract.pickupAt, returnedAt),
            ) - contract.rentPaidVnd,
          );
    const byId = new Map(feeTable.map((item) => [item.id, item]));
    const charges: ReturnCharge[] = [
      ...positive('RENT', rentOwingVnd),
      ...positive('LATE_FEE', values.paperLateFeeVnd),
      ...(values.deliveryOn === true ? positive('PICKUP', values.paperPickupFeeVnd) : []),
      ...(values.feeItems ?? []).flatMap((line) =>
        positive('DAMAGE', (byId.get(line.feeItemId ?? '')?.amountVnd ?? 0) * (line.quantity ?? 0)),
      ),
      ...(values.damages ?? []).flatMap((damage) => positive('DAMAGE', damage.amountVnd)),
    ];
    const settlement = settleReturn({
      charges,
      rentRefundVnd: values.refundOn === true ? (values.refundVnd ?? 0) : 0,
      depositHeldVnd: contract.deposit.heldVnd,
    });
    return {
      lateMinutes,
      listedLateFeeVnd,
      listedPickupFeeVnd,
      rentOwingVnd,
      chargesVnd: charges.reduce((total, charge) => total + charge.amountVnd, 0),
      settlement,
    };
  })();

  const follow = useFollowing(form);
  const { listedLateFeeVnd, listedPickupFeeVnd } = figures;
  // The payment fields hide once the guest pays nothing on top: a hidden foreign amount left on
  // would block the save with nothing on screen to fix.
  const paysOnTop = figures.settlement.guestPaysVnd > 0;
  useEffect(() => {
    if (!paysOnTop && form.getValues('foreignOn')) form.setValue('foreignOn', false);
  }, [paysOnTop, form]);
  useEffect(() => follow('paperLateFeeVnd', listedLateFeeVnd), [follow, listedLateFeeVnd]);
  useEffect(() => follow('paperPickupFeeVnd', listedPickupFeeVnd), [follow, listedPickupFeeVnd]);

  const differs =
    (values.paperLateFeeVnd ?? 0) !== listedLateFeeVnd ||
    (values.deliveryOn === true && (values.paperPickupFeeVnd ?? 0) !== listedPickupFeeVnd);
  const given = contract.itemsGiven;
  const short = {
    helmets: Math.max(0, given.helmets - (values.helmets ?? given.helmets)),
    raincoats: Math.max(0, given.raincoats - (values.raincoats ?? given.raincoats)),
    registrationCopy: given.registrationCopy && values.registrationCopy === false,
  };

  const checkFields = () => toast.show(t('common.checkFields'), 'error');
  const onSubmit = form.handleSubmit(async (body) => {
    if (differs && body.adjustmentReason === '') {
      form.setError('adjustmentReason', { type: 'manual', message: t('contracts.reasonRequired') });
      checkFields();
      return;
    }
    try {
      putContract(queryClient, await mutation.mutateAsync(body));
      toast.show(t('contracts.return.saved'), 'info');
      await navigate(`/contracts/${contract.id}`);
    } catch (error) {
      if (applyServerErrors(form, renameFieldErrors(error, FORM_FIELD_OF), t)) checkFields();
      else toast.show(errorMessage(t, error), 'error');
    }
  }, checkFields);

  return {
    form,
    figures,
    /** What the page draws from the values: the fuel level, and which parts are open. */
    shown: {
      fuelText: t(`contracts.fuelLevels.${values.fuelPercent ?? initial.fuelPercent}`),
      refundOn: values.refundOn === true,
      deliveryOn: values.deliveryOn === true,
    },
    lateHours: Math.ceil(figures.lateMinutes / MINUTES_PER_HOUR),
    differs,
    short,
    locationId: vehicle?.locationId ?? null,
    energyLabelKey: energyLabelKey(model?.type),
    feeTable: feeTable.filter((item) => item.isActive),
    onSubmit,
    isSubmitting: mutation.isPending,
  };
}
