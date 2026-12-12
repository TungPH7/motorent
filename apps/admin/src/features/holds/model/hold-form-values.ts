import type { FleetResponse, Vehicle } from '@motorent/contracts/fleet';
import {
  holdInputSchema,
  type CreateHoldRequest,
  type Hold,
  type ScheduleConflict,
} from '@motorent/contracts/holds';
import { entityIdSchema } from '@motorent/contracts/ids';
import type { ShopSettings } from '@motorent/contracts/settings';
import { z } from 'zod';
import {
  deliveryValuesOf,
  EMPTY_DELIVERY,
  type CustomerChoice,
  type DeliveryValues,
} from '~/lib/rental/rental-form';
import { defaultHoldTimes } from './default-hold-times';

export interface HoldFormValues {
  customer: CustomerChoice | null;
  vehicleId: string;
  pickupAt: string | null;
  returnAt: string | null;
  deliveryOn: boolean;
  delivery: DeliveryValues;
  note: string;
}

/** A save waiting for staff to say "hold anyway" or "change it". */
export interface PendingClash {
  body: CreateHoldRequest;
  conflicts: ScheduleConflict[];
}

/** Checks the form, then gives the request the api checks again (holdInputSchema). */
export const holdFormSchema = z
  .object({
    customer: z.object({ id: entityIdSchema }),
    vehicleId: entityIdSchema,
    pickupAt: z.string(),
    returnAt: z.string(),
    deliveryOn: z.boolean(),
    delivery: z.object({
      address: z.string(),
      distanceMeters: z.number().nullable(),
      estimateId: entityIdSchema.nullable(),
    }),
    note: z.string(),
  })
  .transform((values) => ({
    vehicleId: values.vehicleId,
    customerId: values.customer.id,
    pickupAt: values.pickupAt,
    returnAt: values.returnAt,
    delivery: values.deliveryOn
      ? {
          address: values.delivery.address,
          distanceMeters: values.delivery.distanceMeters,
          estimateId: values.delivery.estimateId,
        }
      : null,
    note: values.note,
    acknowledgeConflicts: false,
  }))
  .pipe(holdInputSchema);

/** Vehicles a hold can be put on: those in use, plus the hold's own if it was retired since. */
export function vehicleChoices(fleet: FleetResponse, hold: Hold | undefined): Vehicle[] {
  return fleet.vehicles.filter((vehicle) => vehicle.isActive || vehicle.id === hold?.vehicle.id);
}

export interface NewHoldDefaults {
  vehicleId: string | null;
  date: string | null;
}

export function holdFormValues(
  hold: Hold | undefined,
  choices: readonly Vehicle[],
  settings: ShopSettings,
  defaults: NewHoldDefaults,
  now: Date,
): HoldFormValues {
  if (hold) {
    return {
      customer: hold.customer,
      vehicleId: hold.vehicle.id,
      pickupAt: hold.pickupAt,
      returnAt: hold.returnAt,
      ...deliveryValuesOf(hold.delivery),
      note: hold.note,
    };
  }
  const vehicleId = choices.some((vehicle) => vehicle.id === defaults.vehicleId)
    ? (defaults.vehicleId ?? '')
    : '';
  return {
    customer: null,
    vehicleId,
    ...defaultHoldTimes(settings.openingHours, defaults.date, now),
    deliveryOn: false,
    delivery: EMPTY_DELIVERY,
    note: '',
  };
}
