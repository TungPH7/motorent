import type { InputHTMLAttributes, Ref } from 'react';
import { useFieldIds } from '../text-field/use-field-ids';
import styles from './switch-field.module.css';

export interface SwitchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  error?: string | undefined;
  ref?: Ref<HTMLInputElement>;
}

/** A checkbox shown as a switch (role="switch"). */
export function SwitchField({ label, error, id, className, ...rest }: SwitchFieldProps) {
  const { inputId, descriptionId } = useFieldIds(id, error !== undefined);
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <input
        {...rest}
        id={inputId}
        type="checkbox"
        role="switch"
        className={styles.switch}
        aria-describedby={descriptionId}
      />
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      {error !== undefined && (
        <p id={descriptionId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
