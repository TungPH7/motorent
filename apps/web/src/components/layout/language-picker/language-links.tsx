'use client';

import { useTranslations } from 'next-intl';
import styles from './language-picker.module.css';
import { useLanguageLinks } from './use-language-picker';

/**
 * The six languages as plain links: each loads the whole page in that language, so the
 * <html lang> and the theme set before paint are right from the first frame.
 */
export function LanguageLinks() {
  const t = useTranslations('language');
  const { options } = useLanguageLinks();
  return (
    <ul role="list" className={styles.list} aria-label={t('choose')}>
      {options.map((option) => (
        <li key={option.locale}>
          <a
            href={option.href}
            hrefLang={option.languageTag}
            lang={option.languageTag}
            aria-current={option.isCurrent ? 'true' : undefined}
            className={styles.option}
          >
            {option.nativeName}
          </a>
        </li>
      ))}
    </ul>
  );
}
