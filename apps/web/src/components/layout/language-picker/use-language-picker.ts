'use client';

import { useLocale } from 'next-intl';
import { isLocale, localeSettings, locales, defaultLocale } from '~/config/i18n';
import { getPathname, usePathname } from '~/i18n/navigation';
import { pathInLanguage } from '~/lib/i18n/language-targets';
import { useLanguageTargets } from './language-targets';

/**
 * The six languages with this page's address in each, the page's own one marked. A guide has its
 * own slug in each language, so it is found through the targets the layout provides.
 */
export function useLanguageLinks() {
  const active = useLocale();
  const current = isLocale(active) ? active : defaultLocale;
  const pathname = usePathname();
  const targets = useLanguageTargets();
  return {
    /** The page's language as its button writes it: "EN". */
    code: current.toUpperCase(),
    options: locales.map((locale) => ({
      locale,
      href: getPathname({ locale, href: pathInLanguage(pathname, locale, targets) }),
      languageTag: localeSettings[locale].languageTag,
      nativeName: localeSettings[locale].nativeName,
      isCurrent: locale === current,
    })),
  };
}
