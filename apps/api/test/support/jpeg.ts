/**
 * The smallest valid baseline JPEG (one white pixel), made by code: it holds no personal data.
 * `padding` appends filler bytes after the image to test the size limit.
 */
const ONE_PIXEL_JPEG =
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////' +
  '////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAB' +
  'PxA=';

export function jpegBytes(padding = 0): Buffer {
  return Buffer.concat([Buffer.from(ONE_PIXEL_JPEG, 'base64'), Buffer.alloc(padding)]);
}

/** A PNG signature: not a JPEG, whatever its name says. */
export const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
