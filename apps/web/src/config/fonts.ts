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

/** The languages whose pages draw Vietnamese letters (styles/fonts.css) from the first layout. */
const VIETNAMESE_FACE_LOCALES: readonly Locale[] = ['vi'];

/** A letter that only the Vietnamese face draws: the unicode-range of styles/fonts.css. */
const VIETNAMESE_FACE_LETTER =
  /[\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01a0\u01a1\u01af\u01b0\u0300\u0301\u0303\u0304\u0308\u0309\u0323\u0329\u1ea0-\u1ef9]/u;

/**
 * Asks the browser for the faces a page needs at once, besides the Latin one. That is the
 * Vietnamese face where the first layout draws its letters: on every Vietnamese page, and in every
 * language when the shop's name, in the header of every page, has one ("Tiệm thử"). Found only by
 * the layout, it came in while the page hydrated, and its swap laid the whole page out again in a
 * task that also ran script, which Lighthouse's simulation put after the framework's download: the
 * speed index rose above the first paint. On the other pages ("₫" is not in the file: tokens.css,
 * "Price signs") a preload would only take bandwidth from the hero photo: there the browser
 * downloads the face where a Vietnamese word shows further down (the sign on frame 8's door, the
 * address on the contact page).
 */
export function preloadFaces(locale: Locale, shopName: string): void {
  if (!VIETNAMESE_FACE_LOCALES.includes(locale) && !VIETNAMESE_FACE_LETTER.test(shopName)) return;
  preload(vietnameseFaceUrl, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
}
