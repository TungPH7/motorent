export interface PngSize {
  width: number;
  height: number;
}

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** After the signature comes the IHDR chunk: length, type, then width and height (big-endian). */
const TYPE_OFFSET = 12;
const WIDTH_OFFSET = 16;
const HEIGHT_OFFSET = 20;
const HEADER_END = 24;
/**
 * The longest edge a PNG may declare (its spec's own limit, 2^31 - 1): an edge past it is no PNG,
 * and would not fit the photo table's 32-bit width and height.
 */
const MAX_EDGE = 0x7fffffff;

export function isPng(bytes: Buffer): boolean {
  return bytes.subarray(0, SIGNATURE.length).equals(SIGNATURE);
}

/**
 * Reads the pixel size from a PNG's IHDR chunk. A buffer that is cut, not a PNG, or with an edge of
 * zero or past `MAX_EDGE` answers null.
 */
export function pngSize(bytes: Buffer): PngSize | null {
  if (bytes.length < HEADER_END || !isPng(bytes)) {
    return null;
  }
  if (bytes.toString('ascii', TYPE_OFFSET, WIDTH_OFFSET) !== 'IHDR') return null;
  const width = bytes.readUInt32BE(WIDTH_OFFSET);
  const height = bytes.readUInt32BE(HEIGHT_OFFSET);
  const fits = (edge: number) => edge > 0 && edge <= MAX_EDGE;
  return fits(width) && fits(height) ? { width, height } : null;
}
