'use client';

import { useLocale } from 'next-intl';
import { useEffect, useRef } from 'react';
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
    current: localeSettings[current],
    options: locales.map((locale) => ({
      locale,
      href: getPathname({ locale, href: pathInLanguage(pathname, locale, targets) }),
      languageTag: localeSettings[locale].languageTag,
      nativeName: localeSettings[locale].nativeName,
      isCurrent: locale === current,
    })),
  };
}

/**
 * Closes the <details> menu as people expect a menu to close: Esc (focus back on its button) and a
 * press anywhere outside it.
 */
export function useDismissibleMenu() {
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      menu.querySelector('summary')?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (menu.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);
  return menuRef;
}
