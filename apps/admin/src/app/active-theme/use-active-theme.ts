import { THEME_ATTRIBUTE_NAME, themeAttributeValue } from '@motorent/contracts/themes';
import { useEffect } from 'react';
import { usePublicSite } from '~/lib/site/public-site-query';

/**
 * Puts the running holiday theme on <html> (data-theme), so the accent tokens follow it. Until the
 * answer arrives, or when the api cannot be reached, the page keeps the shop's red.
 */
export function useActiveTheme(): void {
  const activeTheme = usePublicSite().data?.activeTheme ?? null;
  useEffect(() => {
    const root = document.documentElement;
    if (activeTheme === null) root.removeAttribute(THEME_ATTRIBUTE_NAME);
    else root.setAttribute(THEME_ATTRIBUTE_NAME, themeAttributeValue(activeTheme));
    return () => {
      root.removeAttribute(THEME_ATTRIBUTE_NAME);
    };
  }, [activeTheme]);
}
