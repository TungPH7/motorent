import { Controller } from 'react-hook-form';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import type { BikeModelForm, BikeModelFormValues } from '../../model/use-bike-model-form';

type NumericKey = {
  [K in keyof BikeModelFormValues]: BikeModelFormValues[K] extends number | null ? K : never;
}[keyof BikeModelFormValues];

export interface ModelNumberFieldProps {
  form: BikeModelForm;
  name: NumericKey;
  label: string;
  /** A unit for specs; amounts in đồng use the money field instead. */
  unit?: string | undefined;
  money?: boolean;
}

/** A spec or a price of the model form, bound to its field. */
export function ModelNumberField({
  form,
  name,
  label,
  unit,
  money = false,
}: ModelNumberFieldProps) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => {
        const props = {
          label,
          name: field.name,
          ref: field.ref,
          onBlur: field.onBlur,
          value: field.value,
          onChange: field.onChange,
          error: fieldState.error?.message,
        };
        return money ? <MoneyField {...props} /> : <NumberField {...props} unit={unit} />;
      }}
    />
  );
}
