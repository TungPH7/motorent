'use client';

import { useTranslations } from 'next-intl';
import { CONSENT_REOPEN_EVENT } from '~/lib/measurement/consent';
import styles from './cookie-settings-button.module.css';

/** The footer's way back to the cookie banner: it asks the banner to open, in any time zone. */
export function CookieSettingsButton() {
  const t = useTranslations('consent');
  return (
    <button
      type="button"
      className={styles.button}
      onClick={() => window.dispatchEvent(new Event(CONSENT_REOPEN_EVENT))}
    >
      {t('cookieSettings')}
    </button>
  );
}
