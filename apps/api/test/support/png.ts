/**
 * The head of a PNG of the given size (signature and IHDR), made by code. The api reads no further,
 * so no image data is needed; `padding` appends filler bytes to test the size limit.
 */
export function pngBytes(width: number, height: number, padding = 0): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0); // chunk length
  ihdr.write('IHDR', 4, 'ascii');
  ihdr.writeUInt32BE(width, 8);
  ihdr.writeUInt32BE(height, 12);
  ihdr.writeUInt8(8, 16); // bit depth
  ihdr.writeUInt8(6, 17); // colour type RGBA
  return Buffer.concat([signature, ihdr, Buffer.alloc(padding)]);
}
