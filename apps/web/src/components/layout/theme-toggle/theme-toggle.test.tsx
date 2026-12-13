import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from '~/config/theme';
import { renderWithIntl } from '~/testing/render';
import { ThemeToggle } from './theme-toggle';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  document.documentElement.setAttribute(THEME_ATTRIBUTE, 'light');
});

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  vi.unstubAllGlobals();
});

describe('ThemeToggle', () => {
  it('switches between light and dark, remembers it, and says which', async () => {
    const { user } = renderWithIntl(<ThemeToggle />);
    const button = screen.getByRole('button', { name: 'Switch to dark mode' });
    await user.click(button);
    expect(document.documentElement).toHaveAttribute(THEME_ATTRIBUTE, 'dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Switch to light mode' }));
    expect(document.documentElement).toHaveAttribute(THEME_ATTRIBUTE, 'light');
  });

  it('follows a change made elsewhere, such as another tab', async () => {
    renderWithIntl(<ThemeToggle />);
    await act(async () => {
      document.documentElement.setAttribute(THEME_ATTRIBUTE, 'dark');
      await Promise.resolve();
    });
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
  });
});
