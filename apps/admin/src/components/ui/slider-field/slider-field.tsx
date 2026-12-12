import type { InputHTMLAttributes, Ref } from 'react';
import { useFieldIds } from '../text-field/use-field-ids';
import styles from './slider-field.module.css';

export interface SliderFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange' | 'min' | 'max' | 'step'
> {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  /** The value as people say it ("½"), shown beside the label and read by screen readers. */
  valueText: string;
  ref?: Ref<HTMLInputElement>;
}

/** A level picked on a scale, such as the fuel gauge marks of the paper (0, ¼, ½, ¾, full). */
export function SliderField({
  label,
  value,
  onChange,
  valueText,
  id,
  className,
  ...rest
}: SliderFieldProps) {
  const { inputId } = useFieldIds(id, false);
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <div className={styles.head}>
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
        <output htmlFor={inputId} className={styles.value}>
          {valueText}
        </output>
      </div>
      <input
        {...rest}
        id={inputId}
        type="range"
        className={styles.range}
        value={value}
        aria-valuetext={valueText}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
