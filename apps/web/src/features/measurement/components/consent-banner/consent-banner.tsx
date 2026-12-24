'use client';

import { useConsentBanner } from './use-consent-banner';
import styles from './consent-banner.module.css';

interface ConsentBannerProps {
  /** The privacy page in the guest's language. */
  privacyHref: string;
}

/** The cookie banner for European time zones: two equal buttons and a link to the policy. */
export function ConsentBanner({ privacyHref }: ConsentBannerProps) {
  const { t, visible, acceptRef, accept, decline } = useConsentBanner();
  if (!visible) return null;
  return (
    <section className={styles.banner} aria-label={t('title')}>
      <p className={styles.text}>{t('body')}</p>
      <div className={styles.actions}>
        <button type="button" ref={acceptRef} className={styles.button} onClick={accept}>
          {t('accept')}
        </button>
        <button type="button" className={styles.button} onClick={decline}>
          {t('decline')}
        </button>
      </div>
      <a className={styles.link} href={privacyHref}>
        {t('privacy')}
      </a>
    </section>
  );
}
