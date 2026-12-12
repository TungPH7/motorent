import { firstPeriodRentVnd } from '@motorent/contracts/contracts';
import type { BikeModel, Vehicle } from '@motorent/contracts/fleet';
import { holdDurationMinutes } from '@motorent/contracts/holds';
import { useCallback, useEffect, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import type { Quote } from '~/components/rental/quote-panel/use-quote';
import type { ContractForm } from './use-contract-form';

/** The amounts the shop works out, which follow the bike and the times until staff type over them. */
type FollowingField =
  'paperRentVnd' | 'paperDeliveryFeeVnd' | 'rentPaidVnd' | 'depositVnd' | 'pickupOdometerKm';

/**
 * Fills the paper amounts with the listed price, the rent taken with the first 30 days of it, the
 * deposit with the model's and the odometer with the bike's — each only while staff have not typed
 * their own (the paper is the evidence; §6.3.2).
 */
export function useContractDefaults(
  form: ContractForm,
  quote: Quote | null,
  vehicle: Vehicle | undefined,
  model: BikeModel | undefined,
): void {
  // What the form filled in last, per field: a field still holding it (or empty) keeps following.
  // react-hook-form's dirty state cannot tell: it compares with the (empty) start values.
  const filled = useRef<Partial<Record<FollowingField, number>>>({
    paperDeliveryFeeVnd: form.getValues('paperDeliveryFeeVnd') ?? 0,
  });
  const [paperRent, pickupAt, returnAt] = useWatch({
    control: form.control,
    name: ['paperRentVnd', 'pickupAt', 'returnAt'],
  });
  const follow = useCallback(
    (name: FollowingField, next: number | null | undefined) => {
      if (next === null || next === undefined) return;
      const current = form.getValues(name);
      const typedByStaff = current !== null && current !== filled.current[name];
      if (typedByStaff) return;
      filled.current[name] = next;
      if (current !== next)
        form.setValue(name, next, { shouldValidate: form.formState.isSubmitted });
    },
    [form],
  );
  const listedRent = quote?.rent.totalVnd;
  const listedFee = quote?.deliveryFeeVnd;
  const minutes =
    pickupAt !== null && returnAt !== null ? holdDurationMinutes(pickupAt, returnAt) : null;

  useEffect(() => follow('paperRentVnd', listedRent), [follow, listedRent]);
  useEffect(() => follow('paperDeliveryFeeVnd', listedFee), [follow, listedFee]);
  useEffect(() => {
    if (paperRent !== null && minutes !== null && minutes > 0) {
      follow('rentPaidVnd', firstPeriodRentVnd(paperRent, minutes));
    }
  }, [follow, paperRent, minutes]);
  useEffect(() => follow('depositVnd', model?.depositVnd), [follow, model?.depositVnd]);
  useEffect(() => follow('pickupOdometerKm', vehicle?.odometerKm), [follow, vehicle?.odometerKm]);
}
