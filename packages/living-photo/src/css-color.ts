/** Straight (not premultiplied) RGBA, each channel in [0, 1]. */
export type Rgba = [number, number, number, number];

const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB = /^rgba?\(([^)]*)\)$/i;
const BYTE = 255;
const PERCENT = 100;

function unit(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function parseHex(digits: string): Rgba {
  const full =
    digits.length <= 4
      ? [...digits].map((digit) => digit + digit)
      : (digits.match(/../g) ?? []).map(String);
  const [r = 0, g = 0, b = 0, a = BYTE] = full.map((pair) => parseInt(pair, 16));
  return [r / BYTE, g / BYTE, b / BYTE, a / BYTE];
}

function parseChannel(token: string, scale: number): number | null {
  const percent = token.endsWith('%');
  const value = Number(percent ? token.slice(0, -1) : token);
  if (token === '' || !Number.isFinite(value)) return null;
  return unit(percent ? value / PERCENT : value / scale);
}

function parseRgb(body: string): Rgba | null {
  // Both `r, g, b, a` and `r g b / a`.
  const tokens = body.split(/[\s,/]+/).filter((token) => token !== '');
  if (tokens.length !== 3 && tokens.length !== 4) return null;
  const channels = tokens.map((token, index) => parseChannel(token, index < 3 ? BYTE : 1));
  if (channels.some((channel) => channel === null)) return null;
  const [r = 0, g = 0, b = 0, a = 1] = channels as number[];
  return [r, g, b, a];
}

/**
 * Reads a colour token as the browser serialises a custom property: hex or rgb()/rgba(). Anything
 * else (a named colour, oklch(), color-mix()) is null, so the caller draws nothing rather than a
 * wrong colour.
 */
export function parseCssColor(value: string): Rgba | null {
  const text = value.trim();
  const hex = HEX.exec(text);
  if (hex?.[1] !== undefined) return parseHex(hex[1]);
  const rgb = RGB.exec(text);
  if (rgb?.[1] !== undefined) return parseRgb(rgb[1]);
  return null;
}
