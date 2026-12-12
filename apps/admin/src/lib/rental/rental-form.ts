import type { Delivery } from '@motorent/contracts/holds';
import type { UseFormReturn } from 'react-hook-form';

/** The guest a hold or a contract is for, as the picker shows them. */
export interface CustomerChoice {
  id: string;
  fullName: string;
  phone: string;
}

export interface DeliveryValues {
  address: string;
  /** Metres; null while empty. */
  distanceMeters: number | null;
  /** The estimate the distance came from; dropped when the address changes. */
  estimateId: string | null;
  /** The service's distance of that estimate, to tell a distance typed over it. */
  routedMeters: number | null;
}

export const EMPTY_DELIVERY: DeliveryValues = {
  address: '',
  distanceMeters: null,
  estimateId: null,
  routedMeters: null,
};

/** A saved delivery (hold or contract) as the form edits it. */
export function deliveryValuesOf(
  delivery: Delivery | null,
): Pick<RentalSlice, 'deliveryOn' | 'delivery'> {
  if (delivery === null) return { deliveryOn: false, delivery: EMPTY_DELIVERY };
  return {
    deliveryOn: true,
    delivery: {
      address: delivery.address,
      distanceMeters: delivery.distanceMeters,
      estimateId: delivery.estimateId,
      routedMeters: delivery.estimateId === null ? null : delivery.routedDistanceMeters,
    },
  };
}

/** The fields a hold form and a contract form share: the bike, the times and the delivery. */
export interface RentalSlice {
  vehicleId: string;
  pickupAt: string | null;
  returnAt: string | null;
  deliveryOn: boolean;
  delivery: DeliveryValues;
}

/** A hold or contract form, seen by the shared parts (delivery fields, quote) through its slice. */
export type RentalForm = UseFormReturn<RentalSlice>;

/**
 * The one cast of the shared rental parts: react-hook-form cannot type a field path of a generic
 * form, so each form hands its slice over here. Safe while both forms keep RentalSlice's fields
 * with these names and types (checked by `extends RentalSlice`).
 */
export function asRentalForm<T extends RentalSlice, C, R>(
  form: UseFormReturn<T, C, R>,
): RentalForm {
  return form as unknown as RentalForm;
}
