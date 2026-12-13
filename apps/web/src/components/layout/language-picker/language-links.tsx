'use client';

import styles from './language-picker.module.css';
import { useLanguageLinks } from './use-language-picker';

/**
 * The six languages as plain links: each loads the whole page in that language, so the
 * <html lang> and the theme set before paint are right from the first frame.
 */
export function LanguageLinks({ layout = 'menu' }: { layout?: 'menu' | 'inline' }) {
  const { options } = useLanguageLinks();
  return (
    <ul role="list" className={layout === 'inline' ? styles.inline : styles.list}>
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
