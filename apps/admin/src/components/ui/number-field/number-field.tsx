import type { InputHTMLAttributes, Ref } from 'react';
import { useFieldIds } from '../text-field/use-field-ids';
import styles from './number-field.module.css';
import { useNumberField } from './use-number-field';

export interface NumberFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'ref'
> {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  /** Shown after the number: "km", "đ"… */
  unit?: string | undefined;
  /** Decimals allowed; 0 (default) takes whole numbers only. */
  fractionDigits?: number | undefined;
  /** Thousands marks in whole numbers; off for a number that names something, such as a year. */
  grouping?: boolean | undefined;
  error?: string | undefined;
  hint?: string | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/** A number typed on a phone keypad, shown the way the shop's locale writes it. */
export function NumberField({
  label,
  value,
  onChange,
  unit,
  fractionDigits = 0,
  grouping = true,
  error,
  hint,
  id,
  className,
  ref,
  ...rest
}: NumberFieldProps) {
  const description = error ?? hint;
  const { inputId, descriptionId } = useFieldIds(id, description !== undefined);
  const unitId = unit === undefined ? undefined : `${inputId}-unit`;
  const { text, handleChange, inputMode } = useNumberField({
    value,
    onChange,
    fractionDigits,
    grouping,
  });
  const describedBy = [unitId, descriptionId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div className={styles.box}>
        <input
          {...rest}
          ref={ref}
          id={inputId}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={text}
          onChange={handleChange}
          className={styles.input}
          aria-invalid={error !== undefined}
          aria-describedby={describedBy}
        />
        {unit !== undefined && (
          <span id={unitId} className={styles.unit}>
            {unit}
          </span>
        )}
      </div>
      {description !== undefined && (
        <p id={descriptionId} className={error !== undefined ? styles.error : styles.hint}>
          {description}
        </p>
      )}
    </div>
  );
}
