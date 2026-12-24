import { useActiveTheme } from './use-active-theme';

/** Renders nothing: it sets the holiday theme on <html>. Mounted at the root, so the login page has it too. */
export function ActiveTheme() {
  useActiveTheme();
  return null;
}
