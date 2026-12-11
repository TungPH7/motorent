import type { InputHTMLAttributes, Ref } from 'react';
import styles from './text-field.module.css';
import { useFieldIds } from './use-field-ids';

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  ref?: Ref<HTMLInputElement>;
}

export function TextField({ label, error, hint, id, className, ...rest }: TextFieldProps) {
  const description = error ?? hint;
  const { inputId, descriptionId } = useFieldIds(id, description !== undefined);
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <input
        {...rest}
        id={inputId}
        className={styles.control}
        aria-invalid={error !== undefined}
        aria-describedby={descriptionId}
      />
      {description !== undefined && (
        <p id={descriptionId} className={error !== undefined ? styles.error : styles.hint}>
          {description}
        </p>
      )}
    </div>
  );
}
