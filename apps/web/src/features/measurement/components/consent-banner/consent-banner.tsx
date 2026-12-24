'use client';

import { useConsentBanner } from './use-consent-banner';
import styles from './consent-banner.module.css';

interface ConsentBannerProps {
  /** The privacy page in the guest's language. */
  privacyHref: string;
}

/** The cookie banner for European time zones: two equal buttons and a link to the policy. */
export function ConsentBanner({ privacyHref }: ConsentBannerProps) {
  const { t, visible, titleId, regionRef, accept, decline } = useConsentBanner();
  if (!visible) return null;
  return (
    <section ref={regionRef} className={styles.banner} aria-labelledby={titleId} tabIndex={-1}>
      <h2 id={titleId} className={styles.title}>
        {t('title')}
      </h2>
      <p className={styles.text}>{t('body')}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={accept}>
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
