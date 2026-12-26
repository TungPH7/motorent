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

export function isPng(bytes: Buffer): boolean {
  return bytes.subarray(0, SIGNATURE.length).equals(SIGNATURE);
}

/**
 * Reads the pixel size from a PNG's IHDR chunk. A buffer that is cut or not a PNG answers null.
 */
export function pngSize(bytes: Buffer): PngSize | null {
  if (bytes.length < HEADER_END || !isPng(bytes)) {
    return null;
  }
  if (bytes.toString('ascii', TYPE_OFFSET, WIDTH_OFFSET) !== 'IHDR') return null;
  const width = bytes.readUInt32BE(WIDTH_OFFSET);
  const height = bytes.readUInt32BE(HEIGHT_OFFSET);
  return width > 0 && height > 0 ? { width, height } : null;
}
