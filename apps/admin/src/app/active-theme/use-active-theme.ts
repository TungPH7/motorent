import { THEME_ATTRIBUTE_NAME, themeAttributeValue } from '@motorent/contracts/themes';
import { useEffect } from 'react';
import { ACTIVE_THEME_STORAGE_KEY } from '~/config/app-config';
import { usePublicSite } from '~/lib/site/public-site-query';

function remember(value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(ACTIVE_THEME_STORAGE_KEY);
    else localStorage.setItem(ACTIVE_THEME_STORAGE_KEY, value);
  } catch {
    // Private mode or full storage: the next load paints the shop's red first, then corrects.
  }
}

/**
 * Puts the running holiday theme on <html> (data-theme), so the accent tokens follow it, and
 * remembers it so the next load paints it before React starts (public/theme-init.js). Until the
 * answer arrives, or when the api cannot be reached, the page keeps what it has: the remembered
 * theme, or the shop's red.
 */
export function useActiveTheme(): void {
  const site = usePublicSite().data;
  const activeTheme = site === undefined ? undefined : site.activeTheme;
  useEffect(() => {
    if (activeTheme === undefined) return;
    const root = document.documentElement;
    if (activeTheme === null) {
      root.removeAttribute(THEME_ATTRIBUTE_NAME);
      remember(null);
    } else {
      const value = themeAttributeValue(activeTheme);
      root.setAttribute(THEME_ATTRIBUTE_NAME, value);
      remember(value);
    }
    return () => {
      root.removeAttribute(THEME_ATTRIBUTE_NAME);
    };
  }, [activeTheme]);
}
