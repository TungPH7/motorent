export interface JpegSize {
  width: number;
  height: number;
}

const MARKER_PREFIX = 0xff;
const SOI = 0xd8;
const SOF_FIRST = 0xc0;
const SOF_LAST = 0xcf;
/** Markers in the SOF range that are not frame headers: DHT, JPG and DAC. */
const NOT_A_FRAME = new Set([0xc4, 0xc8, 0xcc]);
/** Markers that stand alone, with no length after them: TEM and RSTn. */
const STANDALONE_FIRST = 0xd0;
const STANDALONE_LAST = 0xd7;
const TEM = 0x01;
/** Start of scan and end of image: no frame header can follow, so the search stops. */
const SOS = 0xda;
const EOI = 0xd9;
/** After the marker and length: precision (1 byte), then height and width (2 bytes each). */
const FRAME_HEADER_BYTES = 5;

/**
 * Reads the pixel size from a JPEG's frame header (SOF marker). A buffer that is cut, damaged
 * or not a JPEG answers null: the caller keeps the photo and simply has no size for it.
 */
export function jpegSize(buffer: Buffer): JpegSize | null {
  if (buffer.length < 4 || buffer[0] !== MARKER_PREFIX || buffer[1] !== SOI) return null;
  let offset = 2;
  while (offset + 1 < buffer.length) {
    if (buffer[offset] !== MARKER_PREFIX) return null;
    const marker = buffer[offset + 1] ?? 0;
    if (marker === MARKER_PREFIX) {
      offset += 1; // fill byte before a marker
      continue;
    }
    if (marker === TEM || (marker >= STANDALONE_FIRST && marker <= STANDALONE_LAST)) {
      offset += 2;
      continue;
    }
    if (marker === SOS || marker === EOI) return null;
    if (offset + 4 > buffer.length) return null;
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= SOF_FIRST && marker <= SOF_LAST && !NOT_A_FRAME.has(marker)) {
      const header = offset + 4;
      if (header + FRAME_HEADER_BYTES > buffer.length) return null;
      const height = buffer.readUInt16BE(header + 1);
      const width = buffer.readUInt16BE(header + 3);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (length < 2) return null;
    offset += 2 + length;
  }
  return null;
}
