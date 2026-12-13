import type { CSSProperties } from 'react';
import { OG_COLORS, OG_FONT_FAMILY, OG_FONT_WEIGHT } from '~/lib/seo/og-style';

/** The card's measures, in the image's pixels (1200×630). */
const PADDING = 72;
const BAR = 16;
export const LOGO_SIZE = 96;
const PHOTO_WIDTH = 520;

/** next/og takes inline styles only, and flex layout: every box with children sets display. */
export const styles = {
  card: {
    position: 'relative',
    display: 'flex',
    width: '100%',
    height: '100%',
    background: OG_COLORS.bg,
    color: OG_COLORS.ink,
    fontFamily: OG_FONT_FAMILY,
    fontWeight: OG_FONT_WEIGHT,
  },
  text: {
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: `${PADDING}px ${PADDING}px ${PADDING + BAR}px`,
  },
  brand: { display: 'flex', alignItems: 'center', gap: 28 },
  shop: { fontSize: 40 },
  // A long name ends in "…" (lineClamp needs display: block in next/og) rather than overflowing.
  hero: { display: 'block', fontSize: 104, lineHeight: 1.05, lineClamp: 2 },
  title: { display: 'block', fontSize: 80, lineHeight: 1.05, lineClamp: 3 },
  host: { fontSize: 32, color: OG_COLORS.muted },
  photo: { width: PHOTO_WIDTH, height: '100%', objectFit: 'cover' },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: BAR,
    background: OG_COLORS.brand,
  },
} satisfies Record<string, CSSProperties>;
