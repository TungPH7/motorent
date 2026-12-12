import { TextField, type TextFieldProps } from '../text-field/text-field';
import { useDateTimeField } from './use-date-time-field';

export interface DateTimeFieldProps extends Omit<
  TextFieldProps,
  'type' | 'value' | 'defaultValue' | 'onChange'
> {
  /** The moment, ISO in UTC; null while empty. */
  value: string | null;
  onChange: (value: string | null) => void;
}

/** A date and a time on the shop's clock (Da Nang), whatever zone the device is set to. */
export function DateTimeField({ value, onChange, ...rest }: DateTimeFieldProps) {
  const { text, handleChange } = useDateTimeField(value, onChange);
  return <TextField {...rest} type="datetime-local" value={text} onChange={handleChange} />;
}
