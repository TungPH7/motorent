import vietnameseFaceUrl from '@motorent/brand/fonts/google-sans-flex-vietnamese.woff2';
import localFont from 'next/font/local';
import { preload } from 'react-dom';
import type { Locale } from './i18n';

/**
 * Google Sans Flex from @motorent/brand (ROND 100, weights 400–900, §6.6.5), self-hosted. The
 * font loader needs literal options, so the paths and ranges are written out here.
 *
 * Latin: preloaded, with a fallback face sized to its metrics so the swap does not move text.
 */
export const brandLatin = localFont({
  src: '../../../../packages/brand/fonts/google-sans-flex-latin.woff2',
  weight: '400 900',
  style: 'normal',
  display: 'swap',
  preload: true,
  adjustFontFallback: 'Arial',
  variable: '--font-gsf-latin',
});

/**
 * The languages whose pages draw Vietnamese letters (styles/fonts.css) from the first layout. They
 * preload that face: found only by the layout, it came in while the page hydrated, and its swap laid
 * the whole page out again in a task that also ran script, which Lighthouse's simulation put after
 * the framework's download: the speed index rose above the first paint. Elsewhere no letter on the
 * first screen is its own ("₫" is not in it: tokens.css, "Price signs"), so a preload would only
 * take bandwidth from the hero photo; the page downloads it where a Vietnamese word shows. A shop
 * name with such letters, which every page draws at its top, would change that.
 */
const VIETNAMESE_FACE_LOCALES: readonly Locale[] = ['vi'];

/** Asks the browser for the faces this language needs at once, besides the Latin one. */
export function preloadFaces(locale: Locale): void {
  if (!VIETNAMESE_FACE_LOCALES.includes(locale)) return;
  preload(vietnameseFaceUrl, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
}
