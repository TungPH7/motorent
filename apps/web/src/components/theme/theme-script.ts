import { DARK_DEVICE_QUERY, THEME_ATTRIBUTE, THEME_MODES, THEME_STORAGE_KEY } from '~/config/theme';

/**
 * Sets the mode on <html> before the first paint: the stored choice, else the device's setting.
 * It runs inline, serialised with its arguments, so it uses nothing from outside its parameters.
 */
export function applyStoredTheme(
  attribute: string,
  storageKey: string,
  modes: readonly string[],
  darkDeviceQuery: string,
): void {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(storageKey);
  } catch {
    // Storage can be blocked (private mode, settings): follow the device.
  }
  const deviceMode = window.matchMedia(darkDeviceQuery).matches ? modes[1] : modes[0];
  const mode = stored !== null && modes.indexOf(stored) !== -1 ? stored : deviceMode;
  if (!mode) return;
  const root = document.documentElement;
  root.setAttribute(attribute, mode);
  root.style.colorScheme = mode;
}

export const THEME_SCRIPT_ARGUMENTS = [
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  THEME_MODES,
  DARK_DEVICE_QUERY,
] as const;

/** The inline script: the function called with its arguments; `<` escaped so no tag can close. */
export const THEME_SCRIPT = `(${applyStoredTheme.toString()})(${JSON.stringify(
  THEME_SCRIPT_ARGUMENTS,
)
  .slice(1, -1)
  .replace(/</g, '\\u003c')})`;
