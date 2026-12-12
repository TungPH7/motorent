import { TextField, type TextFieldProps } from '../text-field/text-field';

export type DateFieldProps = Omit<TextFieldProps, 'type'>;

/** A calendar day; its value is `YYYY-MM-DD`, as the api takes it. */
export function DateField(props: DateFieldProps) {
  return <TextField {...props} type="date" />;
}
