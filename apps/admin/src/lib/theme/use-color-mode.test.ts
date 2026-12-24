import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ACTIVE_THEME_STORAGE_KEY, COLOR_MODE_STORAGE_KEY } from '~/config/app-config';
import themeInitScript from '../../../public/theme-init.js?raw';
import { useColorMode } from './use-color-mode';

describe('useColorMode', () => {
  it('toggles data-mode on <html> and remembers it', () => {
    document.documentElement.dataset.mode = 'light';
    const { result } = renderHook(() => useColorMode());
    expect(result.current.mode).toBe('light');
    act(() => result.current.toggle());
    expect(document.documentElement.dataset.mode).toBe('dark');
    expect(localStorage.getItem('motorent-admin:mode')).toBe('dark');
    expect(result.current.mode).toBe('dark');
  });

  it('uses the storage key that public/theme-init.js reads before paint', () => {
    expect(themeInitScript).toContain(`'${COLOR_MODE_STORAGE_KEY}'`);
  });

  it('reads the key under which <ActiveTheme /> remembers the holiday theme', () => {
    expect(themeInitScript).toContain(`'${ACTIVE_THEME_STORAGE_KEY}'`);
  });
});
