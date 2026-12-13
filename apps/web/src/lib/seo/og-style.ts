/** An Open Graph image's size: the one every network shows large (1.91:1). */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

/** next/og draws with inline styles: the light colours of tokens.css, kept equal by a test. */
export const OG_COLORS = {
  brand: '#e11d2e',
  bg: '#ffffff',
  ink: '#18181b',
  muted: '#6b6b73',
} as const;

/** The family name the TTF is registered under (og-assets.ts). */
export const OG_FONT_FAMILY = 'Google Sans Flex';
export const OG_FONT_WEIGHT = 800;
