'use client';

import { useTranslations } from 'next-intl';
import { LanguageLinks } from './language-links';
import styles from './language-picker.module.css';
import { useDismissibleMenu, useLanguageLinks } from './use-language-picker';

/** The header's language menu: a disclosure that needs no script to open. */
export function LanguagePicker() {
  const t = useTranslations('language');
  const { current } = useLanguageLinks();
  const menuRef = useDismissibleMenu();
  return (
    <details ref={menuRef} className={styles.picker}>
      <summary className={styles.summary} aria-label={t('choose')}>
        <svg className={styles.globe} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
        <span lang={current.languageTag}>{current.nativeName}</span>
      </summary>
      <div className={styles.panel}>
        <LanguageLinks />
      </div>
    </details>
  );
}
