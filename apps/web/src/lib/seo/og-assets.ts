import { readFile } from 'node:fs/promises';
import { OG_FONT_FAMILY, OG_FONT_WEIGHT } from './og-style';

// new URL(…, import.meta.url): the bundler copies both files next to the server code, so the
// standalone server in the Docker image has them (a path built from process.cwd() is not traced).
const FONT_FILE = new URL(
  '../../../node_modules/@motorent/brand/fonts/google-sans-flex-og.ttf',
  import.meta.url,
);
const LOGO_FILE = new URL(
  '../../../node_modules/@motorent/brand/logo/logo-mark.svg',
  import.meta.url,
);

export interface OgAssets {
  fonts: { name: string; data: Buffer; weight: typeof OG_FONT_WEIGHT; style: 'normal' }[];
  /** The logo mark as a data URL. */
  logo: string;
}

let loading: Promise<OgAssets> | undefined;

/** The brand's font and logo for next/og, read once (and again after a failed read). */
export function ogAssets(): Promise<OgAssets> {
  loading ??= Promise.all([readFile(FONT_FILE), readFile(LOGO_FILE)]).then(
    ([font, logo]) => ({
      fonts: [{ name: OG_FONT_FAMILY, data: font, weight: OG_FONT_WEIGHT, style: 'normal' }],
      logo: `data:image/svg+xml;base64,${logo.toString('base64')}`,
    }),
    (error: unknown) => {
      loading = undefined;
      throw error;
    },
  );
  return loading;
}
