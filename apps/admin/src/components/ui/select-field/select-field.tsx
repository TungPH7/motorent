import type { Ref, SelectHTMLAttributes } from 'react';
import fieldStyles from '../text-field/text-field.module.css';
import { useFieldIds } from '../text-field/use-field-ids';
import styles from './select-field.module.css';

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string | undefined;
  ref?: Ref<HTMLSelectElement>;
}

/** Native select (best on phones), styled as a field; options come as children. */
export function SelectField({ label, error, id, className, children, ...rest }: SelectFieldProps) {
  const { inputId, descriptionId } = useFieldIds(id, error !== undefined);
  return (
    <div className={[fieldStyles.field, className].filter(Boolean).join(' ')}>
      <label htmlFor={inputId} className={fieldStyles.label}>
        {label}
      </label>
      <select
        {...rest}
        id={inputId}
        className={[fieldStyles.control, styles.select].join(' ')}
        aria-invalid={error !== undefined}
        aria-describedby={descriptionId}
      >
        {children}
      </select>
      {error !== undefined && (
        <p id={descriptionId} className={fieldStyles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
