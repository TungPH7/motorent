'use client';

import { useLocale } from 'next-intl';
import { useEffect, useRef } from 'react';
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
