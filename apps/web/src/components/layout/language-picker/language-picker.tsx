'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useDismissibleMenu } from '~/lib/browser/use-dismissible-menu';
import { ThemeToggle } from '../theme-toggle/theme-toggle';
import { LanguageLinks } from './language-links';
import styles from './language-picker.module.css';
import { useLanguageLinks } from './use-language-picker';

/** The three bars of the phone's menu button. */
const BARS_PATH = 'M4 7h16M4 12h16M4 17h16';

export interface LanguagePickerProps {
  /** Where it stands: a pill (a round menu button on a phone), or plain words in the footer. */
  placement: 'header' | 'footer';
  /**
   * The header's page links. On a phone the navigation pill is away: this menu lists the pages too,
   * and its button shows three bars instead of the language.
   */
  pages?: ReactNode;
}

/**
 * "EN · Language": a disclosure with the six languages and the light or dark switch, that needs no
 * script to open.
 */
export function LanguagePicker({ placement, pages }: LanguagePickerProps) {
  const t = useTranslations('language');
  const { code } = useLanguageLinks();
  const menuRef = useDismissibleMenu();
  return (
    <details ref={menuRef} className={styles.picker} data-placement={placement}>
      <summary className={styles.summary}>
        {pages !== undefined && (
          <span className={styles.bars}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d={BARS_PATH} />
            </svg>
            <span className={styles.visuallyHidden}>{t('menu')}</span>
          </span>
        )}
        <span className={styles.words}>{t('button', { code })}</span>
      </summary>
      <div className={styles.panel}>
        {pages !== undefined && <div className={styles.pages}>{pages}</div>}
        <LanguageLinks />
        <div className={styles.mode}>
          <ThemeToggle />
        </div>
      </div>
    </details>
  );
}
