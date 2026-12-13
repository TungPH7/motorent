/** The attribute on <html> that carries the mode, read by tokens.css. */
export const THEME_ATTRIBUTE = 'data-mode';
/** Where the guest's choice is remembered (§6.6.5: the browser remembers it). */
export const THEME_STORAGE_KEY = 'theme';
/** Light first: the order the script and the store read them in. */
export const THEME_MODES = ['light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
/** The device's own setting, followed until the guest chooses (§6.6.5). */
export const DARK_DEVICE_QUERY = '(prefers-color-scheme: dark)';
