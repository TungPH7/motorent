'use client';

import { useLocale } from 'next-intl';
import { isLocale, localeSettings, locales, defaultLocale } from '~/config/i18n';
import { getPathname, usePathname } from '~/i18n/navigation';

/** The six languages with this page's address in each, the page's own one marked. */
export function useLanguageLinks() {
  const active = useLocale();
  const current = isLocale(active) ? active : defaultLocale;
  const pathname = usePathname();
  return {
    current: localeSettings[current],
    options: locales.map((locale) => ({
      locale,
      href: getPathname({ locale, href: pathname }),
      languageTag: localeSettings[locale].languageTag,
      nativeName: localeSettings[locale].nativeName,
      isCurrent: locale === current,
    })),
  };
}
