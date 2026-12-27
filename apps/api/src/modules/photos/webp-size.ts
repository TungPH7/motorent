export interface WebpSize {
  width: number;
  height: number;
}

/** A RIFF container: "RIFF", its length, "WEBP", then the first chunk's type, length and data. */
const FORM_OFFSET = 8;
const CHUNK_OFFSET = 12;
const DATA_OFFSET = 20;
const CHUNK_TYPE_BYTES = 4;

/** `VP8X`: flags and reserved (4 bytes), then the canvas width and height less one, 24 bits each. */
const VP8X_WIDTH_OFFSET = DATA_OFFSET + 4;
const VP8X_HEIGHT_OFFSET = DATA_OFFSET + 7;
const VP8X_END = DATA_OFFSET + 10;
/** `VP8L` (lossless): a signature byte, then width and height less one, 14 bits each. */
const VP8L_SIGNATURE = 0x2f;
const VP8L_END = DATA_OFFSET + 5;
/** `VP8 ` (lossy): a 3-byte frame tag, a start code, then width and height, 14 bits each. */
const VP8_START_OFFSET = DATA_OFFSET + 3;
const VP8_START_CODE = Buffer.from([0x9d, 0x01, 0x2a]);
const VP8_END = DATA_OFFSET + 10;
const SIZE_MASK = 0x3fff;
const SIZE_BITS = 14;

export function isWebp(bytes: Buffer): boolean {
  return (
    bytes.toString('ascii', 0, CHUNK_TYPE_BYTES) === 'RIFF' &&
    bytes.toString('ascii', FORM_OFFSET, CHUNK_OFFSET) === 'WEBP'
  );
}

/**
 * Reads the pixel size from a WebP's first chunk. A buffer that is cut or not a WebP answers null.
 */
export function webpSize(bytes: Buffer): WebpSize | null {
  if (!isWebp(bytes)) return null;
  const chunk = bytes.toString('ascii', CHUNK_OFFSET, CHUNK_OFFSET + CHUNK_TYPE_BYTES);
  if (chunk === 'VP8X') {
    if (bytes.length < VP8X_END) return null;
    return {
      width: bytes.readUIntLE(VP8X_WIDTH_OFFSET, 3) + 1,
      height: bytes.readUIntLE(VP8X_HEIGHT_OFFSET, 3) + 1,
    };
  }
  if (chunk === 'VP8L') {
    if (bytes.length < VP8L_END || bytes[DATA_OFFSET] !== VP8L_SIGNATURE) return null;
    const bits = bytes.readUInt32LE(DATA_OFFSET + 1);
    return {
      width: (bits & SIZE_MASK) + 1,
      height: ((bits >>> SIZE_BITS) & SIZE_MASK) + 1,
    };
  }
  if (chunk !== 'VP8 ' || bytes.length < VP8_END) return null;
  const start = bytes.subarray(VP8_START_OFFSET, VP8_START_OFFSET + VP8_START_CODE.length);
  if (!start.equals(VP8_START_CODE)) return null;
  const width = bytes.readUInt16LE(VP8_START_OFFSET + 3) & SIZE_MASK;
  const height = bytes.readUInt16LE(VP8_START_OFFSET + 5) & SIZE_MASK;
  return width > 0 && height > 0 ? { width, height } : null;
}
