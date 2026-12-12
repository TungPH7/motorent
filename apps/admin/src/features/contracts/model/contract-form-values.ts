import {
  createContractRequestSchema,
  MAX_ITEMS_GIVEN,
  PAYMENT_METHODS,
  type Contract,
  type PaymentMethod,
} from '@motorent/contracts/contracts';
import { SPEC_LIMITS, type FleetResponse, type Vehicle } from '@motorent/contracts/fleet';
import type { Hold } from '@motorent/contracts/holds';
import { entityIdSchema } from '@motorent/contracts/ids';
import { MAX_VND } from '@motorent/contracts/money';
import { z } from 'zod';
import {
  deliveryValuesOf,
  EMPTY_DELIVERY,
  type CustomerChoice,
  type RentalSlice,
} from '~/lib/rental/rental-form';
import { addShopDays, fromShopInput, toShopInput } from '~/lib/time/shop-time';

/** The paper contract as staff type it, in the order of the paper (docs/hop-dong/mau-hop-dong.md). */
export interface ContractFormValues extends RentalSlice {
  /** Made once with the form: a save sent again after a lost answer finds the contract saved. */
  requestId: string;
  holdId: string | null;
  paperNumber: string;
  customer: CustomerChoice | null;
  driverIds: string[];
  paperRentVnd: number | null;
  paperDeliveryFeeVnd: number | null;
  adjustmentReason: string;
  rentPaidVnd: number | null;
  paymentMethod: PaymentMethod;
  foreignOn: boolean;
  foreignCurrency: string;
  /** With up to two decimals. */
  foreignAmount: number | null;
  depositVnd: number | null;
  depositMethod: PaymentMethod;
  helmets: number | null;
  raincoats: number | null;
  registrationCopy: boolean;
  pickupOdometerKm: number | null;
  fuelPercent: number;
  unlicensedAcknowledged: boolean;
  note: string;
}

/** The marks of the fuel gauge on the paper: empty, ¼, ½, ¾, full. */
export const FUEL_STEP_PERCENT = 25;
const FULL_PERCENT = 100;
const CURRENCY_CODE = /^[A-Z]{3}$/;

/** Where a contract starts: a hold (`?holdId=`), another contract of the guest, or nothing. */
export interface ContractStart {
  hold: Hold | undefined;
  sameGuestAs: Contract | undefined;
}

const amount = z.number().int().min(0).max(MAX_VND);
const count = z.number().int().min(0).max(MAX_ITEMS_GIVEN);

/** Checks the form under its own field names, then gives the request the api checks again. */
export const contractFormSchema = z
  .object({
    requestId: z.string(),
    holdId: entityIdSchema.nullable(),
    paperNumber: z.string(),
    customer: z.object({ id: entityIdSchema }),
    driverIds: z.array(entityIdSchema),
    vehicleId: entityIdSchema,
    pickupAt: z.string(),
    returnAt: z.string(),
    deliveryOn: z.boolean(),
    delivery: z.object({
      address: z.string(),
      distanceMeters: z.number().nullable(),
      estimateId: entityIdSchema.nullable(),
    }),
    paperRentVnd: amount,
    paperDeliveryFeeVnd: amount,
    adjustmentReason: z.string(),
    rentPaidVnd: amount,
    paymentMethod: z.enum(PAYMENT_METHODS),
    foreignOn: z.boolean(),
    foreignCurrency: z.string(),
    foreignAmount: z.number().nullable(),
    depositVnd: amount,
    depositMethod: z.enum(PAYMENT_METHODS),
    helmets: count,
    raincoats: count,
    registrationCopy: z.boolean(),
    pickupOdometerKm: z.number().int().min(0).max(SPEC_LIMITS.odometerKm),
    fuelPercent: z.number(),
    unlicensedAcknowledged: z.boolean(),
    note: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.rentPaidVnd > values.paperRentVnd) {
      ctx.addIssue({ code: 'custom', path: ['rentPaidVnd'], params: { key: 'paymentTooHigh' } });
    }
    if (!values.foreignOn) return;
    if (!CURRENCY_CODE.test(values.foreignCurrency.trim().toUpperCase())) {
      ctx.addIssue({ code: 'custom', path: ['foreignCurrency'], params: { key: 'currencyCode' } });
    }
    if (values.foreignAmount === null || values.foreignAmount <= 0) {
      ctx.addIssue({ code: 'custom', path: ['foreignAmount'], params: { key: 'required' } });
    }
  })
  .transform((values) => ({
    requestId: values.requestId,
    holdId: values.holdId,
    paperNumber: values.paperNumber,
    customerId: values.customer.id,
    driverIds: values.driverIds,
    vehicleId: values.vehicleId,
    pickupAt: values.pickupAt,
    returnAt: values.returnAt,
    delivery: values.deliveryOn
      ? {
          address: values.delivery.address,
          distanceMeters: values.delivery.distanceMeters,
          estimateId: values.delivery.estimateId,
        }
      : null,
    paperRentVnd: values.paperRentVnd,
    paperDeliveryFeeVnd: values.deliveryOn ? values.paperDeliveryFeeVnd : 0,
    adjustmentReason: values.adjustmentReason,
    deposit: { amountVnd: values.depositVnd, method: values.depositMethod },
    payment: {
      rentVnd: values.rentPaidVnd,
      method: values.paymentMethod,
      foreignCash: values.foreignOn
        ? {
            currency: values.foreignCurrency.trim().toUpperCase(),
            amount: values.foreignAmount ?? 0,
          }
        : null,
    },
    itemsGiven: {
      helmets: values.helmets,
      raincoats: values.raincoats,
      registrationCopy: values.registrationCopy,
    },
    pickupOdometerKm: values.pickupOdometerKm,
    fuelPercent: values.fuelPercent,
    unlicensedAcknowledged: values.unlicensedAcknowledged,
    note: values.note,
    acknowledgeConflicts: false,
  }))
  .pipe(createContractRequestSchema);

/** Bikes a contract can be on: those in use, plus the hold's own if it was retired since. */
export function contractVehicles(fleet: FleetResponse, hold: Hold | undefined): Vehicle[] {
  return fleet.vehicles.filter((vehicle) => vehicle.isActive || vehicle.id === hold?.vehicle.id);
}

/** Now, to the minute, as a time field holds it: a contract is entered as the bike leaves. */
function nowToTheMinute(now: Date): string {
  return fromShopInput(toShopInput(now.toISOString())) ?? now.toISOString();
}

/**
 * The form at its start. Amounts the shop works out (listed price, rent taken, deposit, odometer)
 * stay empty here: they follow the bike and the times until staff type over them.
 */
export function contractFormValues(start: ContractStart, now: Date): ContractFormValues {
  const { hold, sameGuestAs } = start;
  const pickupAt = hold?.pickupAt ?? nowToTheMinute(now);
  const customer = hold?.customer ?? sameGuestAs?.customer ?? null;
  return {
    requestId: crypto.randomUUID(),
    holdId: hold?.id ?? null,
    paperNumber: '',
    customer: customer && { id: customer.id, fullName: customer.fullName, phone: customer.phone },
    driverIds: sameGuestAs?.drivers.map((driver) => driver.id) ?? [],
    vehicleId: hold?.vehicle.id ?? '',
    pickupAt,
    returnAt: hold?.returnAt ?? addShopDays(new Date(pickupAt), 1).toISOString(),
    ...(hold ? deliveryValuesOf(hold.delivery) : { deliveryOn: false, delivery: EMPTY_DELIVERY }),
    paperRentVnd: null,
    paperDeliveryFeeVnd: 0,
    adjustmentReason: '',
    rentPaidVnd: null,
    paymentMethod: 'CASH',
    foreignOn: false,
    foreignCurrency: '',
    foreignAmount: null,
    depositVnd: null,
    depositMethod: 'CASH',
    helmets: 1,
    raincoats: 0,
    registrationCopy: false,
    pickupOdometerKm: null,
    fuelPercent: FULL_PERCENT,
    unlicensedAcknowledged: false,
    note: '',
  };
}
