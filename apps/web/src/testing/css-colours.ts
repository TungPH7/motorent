/** The colours written `--<prefix>-color-<name>: #rrggbb` in the block a pattern finds, by name. */
export function hexTokens(css: string, block: RegExp, prefix: string): Record<string, string> {
  const found = block.exec(css)?.[1] ?? '';
  const token = new RegExp(`--${prefix}-color-([\\w-]+):\\s*(#[0-9a-f]{6})\\b`, 'g');
  return Object.fromEntries(
    [...found.matchAll(token)].map(([, name, hex]) => [name ?? '', hex ?? '']),
  );
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((index) => {
    const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast of two colours; 1 when one is missing. */
export function contrast(a: string | undefined, b: string | undefined): number {
  if (a === undefined || b === undefined) return 1;
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
