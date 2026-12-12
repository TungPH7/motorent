import {
  deliveryFee,
  MAX_DELIVERY_METERS,
  type DeliveryRule,
} from '@motorent/contracts/delivery-fee';
import type { BikeModel, Vehicle } from '@motorent/contracts/fleet';
import { holdDurationMinutes } from '@motorent/contracts/holds';
import {
  MAX_RENTAL_DAYS,
  MINUTES_PER_DAY,
  rentalPrice,
  type RentalPrice,
} from '@motorent/contracts/pricing';
import { useWatch } from 'react-hook-form';
import type { RentalForm } from '~/lib/rental/rental-form';

export interface Quote {
  rent: RentalPrice;
  /** Null without delivery; undefined while the distance is still missing. */
  deliveryFeeVnd: number | null | undefined;
  totalVnd: number;
}

const MAX_HOLD_MINUTES = MAX_RENTAL_DAYS * MINUTES_PER_DAY;

/** The listed price of what is being typed: the shared pricing and delivery rules, as the api has them. */
export function useQuote(
  form: RentalForm,
  vehicles: readonly Vehicle[],
  bikeModels: readonly BikeModel[],
  rule: DeliveryRule,
): Quote | null {
  const [vehicleId, pickupAt, returnAt, deliveryOn, distanceMeters] = useWatch({
    control: form.control,
    name: ['vehicleId', 'pickupAt', 'returnAt', 'deliveryOn', 'delivery.distanceMeters'],
  });
  const vehicle = vehicles.find((item) => item.id === vehicleId);
  const model = bikeModels.find((item) => item.id === vehicle?.bikeModelId);
  if (!model || pickupAt === null || returnAt === null) return null;
  const minutes = holdDurationMinutes(pickupAt, returnAt);
  if (!(minutes > 0 && minutes <= MAX_HOLD_MINUTES)) return null;
  const rent = rentalPrice(model, minutes);
  const knownDistance =
    distanceMeters !== null &&
    Number.isInteger(distanceMeters) &&
    distanceMeters >= 0 &&
    distanceMeters <= MAX_DELIVERY_METERS;
  const fee = !deliveryOn ? null : knownDistance ? deliveryFee(rule, distanceMeters) : undefined;
  return { rent, deliveryFeeVnd: fee, totalVnd: rent.totalVnd + (fee ?? 0) };
}
