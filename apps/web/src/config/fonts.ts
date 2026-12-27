import localFont from 'next/font/local';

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
 * Vietnamese letters and ₫ (Google Fonts' vietnamese range, as in google-sans-flex.css).
 * Preloaded too: the home page's price card and every price draw ₫ with it, /vi pages and the
 * shop's name their letters. Found only by the first layout, it came in while the page hydrated,
 * and its swap laid the whole page out again in a task that also ran script, which Lighthouse's
 * simulation put after the framework's download: the speed index rose above the first paint
 * (fonts.test.ts). No fallback face of its own, or that face would draw Latin text before the
 * Latin face.
 */
export const brandVietnamese = localFont({
  src: '../../../../packages/brand/fonts/google-sans-flex-vietnamese.woff2',
  weight: '400 900',
  style: 'normal',
  display: 'swap',
  preload: true,
  adjustFontFallback: false,
  variable: '--font-gsf-vi',
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB',
    },
  ],
});
