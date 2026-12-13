import {
  DARK_DEVICE_QUERY,
  THEME_ATTRIBUTE,
  THEME_MODES,
  THEME_STORAGE_KEY,
  type ThemeMode,
} from '~/config/theme';

const isMode = (value: string | null): value is ThemeMode =>
  value !== null && (THEME_MODES as readonly string[]).includes(value);

/** The mode on the page now; null before the theme script ran (on the server). */
export function readMode(): ThemeMode | null {
  const value = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  return isMode(value) ? value : null;
}

function storedChoice(): ThemeMode | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isMode(value) ? value : null;
  } catch {
    return null;
  }
}

function apply(mode: ThemeMode): void {
  const root = document.documentElement;
  root.setAttribute(THEME_ATTRIBUTE, mode);
  root.style.colorScheme = mode;
}

/** The guest's choice: shown now and remembered for the next visit. */
export function chooseMode(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Not remembered when storage is blocked; the page still changes.
  }
  apply(mode);
}

/**
 * Calls back whenever the mode on the page changes. Until the guest chooses, the page follows the
 * device's setting as it changes; a choice made in another tab is followed too.
 */
export function subscribeMode(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [THEME_ATTRIBUTE],
  });
  const device = window.matchMedia(DARK_DEVICE_QUERY);
  const onDevice = () => {
    if (storedChoice() === null) apply(device.matches ? 'dark' : 'light');
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    const choice = storedChoice();
    if (choice) apply(choice);
    else onDevice();
  };
  device.addEventListener('change', onDevice);
  window.addEventListener('storage', onStorage);
  return () => {
    observer.disconnect();
    device.removeEventListener('change', onDevice);
    window.removeEventListener('storage', onStorage);
  };
}
