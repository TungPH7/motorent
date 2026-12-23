import { useState } from 'react';
import { useTranslations } from 'use-intl';
import styles from './back-translation-field.module.css';
import {
  useBackTranslationField,
  type BackTranslationFieldArgs,
} from './use-back-translation-field';

/** A Vietnamese reading of a ko, zh, ja or fr draft, kept beside it so the owner can check it. */
export function BackTranslationField(props: BackTranslationFieldArgs) {
  const t = useTranslations('content.backTranslation');
  const { field, maxLength, staleFrom, error } = useBackTranslationField(props);
  // Open at first when there is a text; after that the user's toggle decides.
  const [open, setOpen] = useState(props.tab.backTranslationRevision !== null);
  return (
    <details
      className={styles.details}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className={styles.summary}>{t('summary')}</summary>
      <div className={styles.content}>
        {staleFrom !== null && (
          <p role="status" className={styles.stale}>
            {t('stale', { revision: staleFrom })}
          </p>
        )}
        <label className={styles.label}>
          <span className={styles.labelText}>{t('field')}</span>
          <textarea
            {...field}
            className={styles.control}
            rows={8}
            maxLength={maxLength}
            aria-invalid={error !== undefined}
          />
        </label>
        {error !== undefined && <p className={styles.error}>{error}</p>}
      </div>
    </details>
  );
}
