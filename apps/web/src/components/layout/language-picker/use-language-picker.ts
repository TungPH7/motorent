'use client';

import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { isLocale, localeSettings, locales, defaultLocale } from '~/config/i18n';
import { BIKE_QUERY } from '~/config/routes';
import { getPathname, usePathname } from '~/i18n/navigation';
import { pathInLanguage } from '~/lib/i18n/language-targets';
import { useLanguageTargets } from './language-targets';

/**
 * The six languages with this page's address in each, the page's own one marked. A guide has its
 * own slug in each language, so it is found through the targets the layout provides. A model's page
 * stays at the bike it shows (`?bike=`, which follows a guest's pick); the rest of the query belongs
 * to this visit's address. Every page is rendered on request (the layout), so the server knows the query too.
 */
export function useLanguageLinks() {
  const active = useLocale();
  const current = isLocale(active) ? active : defaultLocale;
  const pathname = usePathname();
  const targets = useLanguageTargets();
  const bike = useSearchParams().get(BIKE_QUERY);
  const query = bike === null ? '' : `?${new URLSearchParams({ [BIKE_QUERY]: bike }).toString()}`;
  return {
    /** The page's language as its button writes it: "EN". */
    code: current.toUpperCase(),
    options: locales.map((locale) => ({
      locale,
      href: `${getPathname({ locale, href: pathInLanguage(pathname, locale, targets) })}${query}`,
      languageTag: localeSettings[locale].languageTag,
      nativeName: localeSettings[locale].nativeName,
      isCurrent: locale === current,
    })),
  };
}
