import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from '~/config/theme';
import { applyStoredTheme, THEME_SCRIPT, THEME_SCRIPT_ARGUMENTS } from './theme-script';

function device(dark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: dark && query.includes('dark') }));
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  document.documentElement.style.colorScheme = '';
  vi.unstubAllGlobals();
});

describe('applyStoredTheme', () => {
  it("follows the device's setting on a first visit", () => {
    device(true);
    applyStoredTheme(...THEME_SCRIPT_ARGUMENTS);
    expect(document.documentElement).toHaveAttribute(THEME_ATTRIBUTE, 'dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('applies the stored choice over the device, before paint', () => {
    device(true);
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    applyStoredTheme(...THEME_SCRIPT_ARGUMENTS);
    expect(document.documentElement).toHaveAttribute(THEME_ATTRIBUTE, 'light');
  });

  it('ignores a stored value that is not a mode', () => {
    device(false);
    localStorage.setItem(THEME_STORAGE_KEY, '<script>');
    applyStoredTheme(...THEME_SCRIPT_ARGUMENTS);
    expect(document.documentElement).toHaveAttribute(THEME_ATTRIBUTE, 'light');
  });

  it('ships as one self-contained script with no closing tag inside', () => {
    expect(THEME_SCRIPT.startsWith('(')).toBe(true);
    expect(THEME_SCRIPT).not.toMatch(/<\/script/i);
  });
});
