import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { useFieldIds } from '../text-field/use-field-ids';
import styles from './checkbox-field.module.css';

export interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  /** A second line under the label, e.g. a rider's licence. */
  detail?: ReactNode;
  error?: string | undefined;
  ref?: Ref<HTMLInputElement>;
}

/** A plain checkbox: one of several to pick (riders), or a box to tick (a signed undertaking). */
export function CheckboxField({
  label,
  detail,
  error,
  id,
  className,
  ...rest
}: CheckboxFieldProps) {
  const { inputId, descriptionId } = useFieldIds(id, error !== undefined);
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <input
        {...rest}
        id={inputId}
        type="checkbox"
        className={styles.box}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={descriptionId}
      />
      <label htmlFor={inputId} className={styles.label}>
        {label}
        {detail !== undefined && <span className={styles.detail}>{detail}</span>}
      </label>
      {error !== undefined && (
        <p id={descriptionId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
