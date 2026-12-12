/** One white pixel, a baseline JPEG made by code (no personal data); starts with its SOI marker. */
const ONE_PIXEL_JPEG =
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////' +
  '////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAB' +
  'PxA=';

const TAG_EXIF_IFD = 0x8769;
const TAG_DATE_TIME_ORIGINAL = 0x9003;
const TAG_OFFSET_TIME_ORIGINAL = 0x9011;
const TYPE_ASCII = 2;
const TYPE_LONG = 4;
const IFD_ENTRY_BYTES = 12;

function ascii(text: string): number[] {
  return [...text].map((char) => char.charCodeAt(0)).concat(0);
}

/** The pixel JPEG alone, without EXIF. */
export function plainJpeg(): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(ONE_PIXEL_JPEG), (char) => char.charCodeAt(0));
}

/**
 * The pixel JPEG with an APP1 Exif segment holding `DateTimeOriginal` ("YYYY:MM:DD HH:MM:SS") and,
 * when given, `OffsetTimeOriginal` ("+09:00"), as a phone camera writes them. Test-only.
 */
export function buildExifJpeg(tags: {
  dateTimeOriginal: string;
  offsetTimeOriginal?: string;
}): Uint8Array<ArrayBuffer> {
  const values = [
    { tag: TAG_DATE_TIME_ORIGINAL, bytes: ascii(tags.dateTimeOriginal) },
    ...(tags.offsetTimeOriginal === undefined
      ? []
      : [{ tag: TAG_OFFSET_TIME_ORIGINAL, bytes: ascii(tags.offsetTimeOriginal) }]),
  ];
  const ifd0Offset = 8;
  const ifd0Bytes = 2 + IFD_ENTRY_BYTES + 4;
  const exifIfdOffset = ifd0Offset + ifd0Bytes;
  const exifIfdBytes = 2 + IFD_ENTRY_BYTES * values.length + 4;
  let dataOffset = exifIfdOffset + exifIfdBytes;

  const tiff: number[] = [];
  const u16 = (value: number) => tiff.push(value & 0xff, (value >> 8) & 0xff);
  const u32 = (value: number) => {
    u16(value & 0xffff);
    u16((value >>> 16) & 0xffff);
  };
  tiff.push(0x49, 0x49); // "II": little-endian
  u16(42);
  u32(ifd0Offset);
  u16(1);
  u16(TAG_EXIF_IFD);
  u16(TYPE_LONG);
  u32(1);
  u32(exifIfdOffset);
  u32(0);
  u16(values.length);
  const data: number[] = [];
  for (const value of values) {
    u16(value.tag);
    u16(TYPE_ASCII);
    u32(value.bytes.length);
    u32(dataOffset);
    data.push(...value.bytes);
    dataOffset += value.bytes.length;
  }
  u32(0);
  tiff.push(...data);

  const payload = [...ascii('Exif'), 0, ...tiff];
  const length = payload.length + 2;
  const app1 = [0xff, 0xe1, (length >> 8) & 0xff, length & 0xff, ...payload];
  const jpeg = plainJpeg();
  return Uint8Array.from([...jpeg.slice(0, 2), ...app1, ...jpeg.slice(2)]);
}
