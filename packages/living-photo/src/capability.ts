/** What decides whether a page may swap a still photo for a living one. */
export interface LivingPhotoEnvironment {
  reducedMotion: boolean;
  saveData: boolean;
  webgl: boolean;
  /** `navigator.deviceMemory` (Chromium only, rounded down to a power of two); null elsewhere. */
  deviceMemoryGb: number | null;
}

/** A device with this much memory or less keeps the still photo. */
export const WEAK_DEVICE_MEMORY_GB = 2;

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function canAnimate(env: LivingPhotoEnvironment): boolean {
  if (env.reducedMotion || env.saveData || !env.webgl) return false;
  return env.deviceMemoryGb === null || env.deviceMemoryGb > WEAK_DEVICE_MEMORY_GB;
}

/** Client hints that are not in every browser, hence not in the DOM typings. */
interface NavigatorHints {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
}

/**
 * Reads the environment without creating a WebGL context: the renderer creates the only one, and
 * returns null (the still photo stays) when the GPU refuses it.
 */
export function readEnvironment(win: Window): LivingPhotoEnvironment {
  const nav: Navigator & NavigatorHints = win.navigator;
  return {
    reducedMotion: win.matchMedia(REDUCED_MOTION_QUERY).matches,
    saveData: nav.connection?.saveData === true,
    webgl: 'WebGLRenderingContext' in win,
    deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
  };
}
