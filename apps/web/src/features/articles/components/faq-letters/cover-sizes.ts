import type { ArticlePhoto } from '~/lib/photos/article-photos';

/**
 * An open letter's stamp, as faq-tokens.module.css draws it: its width in pixels, its height and its
 * rim in shares of that width.
 */
export const STAMP = { phone: 76, wide: 112, height: 1.18, rim: 0.085 } as const;

const PIXELS_PER_REM = 16;
/** A cover of unknown size is taken for one of the usual shape. */
const USUAL_RATIO = 16 / 9;

/** Rounded up: a photo a hair too small would be stretched. */
const rem = (pixels: number) => `${Math.ceil((pixels / PIXELS_PER_REM) * 10) / 10}rem`;

/**
 * The width a guide's cover is laid out at on a stamp. It covers the stamp's upright window, so a
 * landscape photo is as wide as the window's height makes it, and most of that is cut away.
 */
export function coverSizes({ width, height }: Pick<ArticlePhoto, 'width' | 'height'>): string {
  const ratio = width !== null && height !== null ? width / height : USUAL_RATIO;
  const laidOut = (stamp: number) =>
    rem(stamp * Math.max(1 - 2 * STAMP.rim, (STAMP.height - 2 * STAMP.rim) * ratio));
  return `(min-width: 64rem) ${laidOut(STAMP.wide)}, ${laidOut(STAMP.phone)}`;
}
