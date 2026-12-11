import { useCallback, useState } from 'react';
import { COLOR_MODE_STORAGE_KEY } from '~/config/app-config';

export type ColorMode = 'light' | 'dark';

function currentMode(): ColorMode {
  return document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light';
}

/** Light/dark mode: `data-mode` on <html> (set before paint by public/theme-init.js) and remembered. */
export function useColorMode(): { mode: ColorMode; toggle: () => void } {
  const [mode, setMode] = useState<ColorMode>(currentMode);

  const toggle = useCallback(() => {
    const next: ColorMode = currentMode() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.mode = next;
    try {
      localStorage.setItem(COLOR_MODE_STORAGE_KEY, next);
    } catch {
      // Private mode or full storage: the choice lasts for this page only.
    }
    setMode(next);
  }, []);

  return { mode, toggle };
}
