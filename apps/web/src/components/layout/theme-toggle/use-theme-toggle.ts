'use client';

import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { chooseMode, readMode, subscribeMode } from '~/lib/theme/theme-store';

/** The moon/sun button: switches the mode and names the mode it switches to. */
export function useThemeToggle() {
  const t = useTranslations('theme');
  // null on the server and before hydration; the icons follow the mode by CSS meanwhile.
  const mode = useSyncExternalStore(subscribeMode, readMode, () => null);
  return {
    label: mode === 'dark' ? t('toLight') : t('toDark'),
    toggle: () => chooseMode((readMode() ?? 'light') === 'dark' ? 'light' : 'dark'),
  };
}
