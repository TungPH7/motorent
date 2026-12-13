import type { BikeModel } from '@motorent/contracts/fleet';
import { vehicleTypeSchema } from '@motorent/contracts/fleet';
import { MAX_VND } from '@motorent/contracts/money';
import type { RatePlan } from '@motorent/contracts/pricing';
import { useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { specsFor, useBikeModelForm } from '../../model/use-bike-model-form';

type PriceValues = { [K in keyof RatePlan]: number | null };

/** The four prices as a rate plan, or null while one is missing or out of range. */
export function toRatePlan({ dayVnd, weekVnd, monthVnd, hourVnd }: PriceValues): RatePlan | null {
  if (dayVnd === null || weekVnd === null || monthVnd === null || hourVnd === null) return null;
  const plan = { dayVnd, weekVnd, monthVnd, hourVnd };
  return Object.values(plan).every(
    (price) => Number.isInteger(price) && price > 0 && price <= MAX_VND,
  )
    ? plan
    : null;
}

/** The model form plus what its view derives as the user types: specs shown and the rate plan. */
export function useBikeModelFormView(model: BikeModel | undefined) {
  const { form, onSubmit, isSubmitting, changeType, followName } = useBikeModelForm(model);
  const [type, dayVnd, weekVnd, monthVnd, hourVnd] = useWatch({
    control: form.control,
    name: ['type', 'dayVnd', 'weekVnd', 'monthVnd', 'hourVnd'],
  });
  const plan = useMemo(
    () => toRatePlan({ dayVnd, weekVnd, monthVnd, hourVnd }),
    [dayVnd, weekVnd, monthVnd, hourVnd],
  );
  return {
    form,
    onSubmit,
    isSubmitting,
    followName,
    plan,
    specs: specsFor(type),
    changeType: (value: string) => {
      const parsed = vehicleTypeSchema.safeParse(value);
      if (parsed.success) changeType(parsed.data);
    },
  };
}
