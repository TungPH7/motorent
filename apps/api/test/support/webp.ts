/**
 * The head of a WebP of the given size, made by code: the RIFF container and the first chunk, up
 * to the last byte that holds the size. The api reads no further, so no image data is needed.
 */
export function webpBytes(chunk: 'VP8X' | 'VP8L' | 'VP8 ', width: number, height: number): Buffer {
  const data = chunkData(chunk, width, height);
  const header = Buffer.alloc(20);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(12 + data.length, 4);
  header.write('WEBP', 8, 'ascii');
  header.write(chunk, 12, 'ascii');
  header.writeUInt32LE(data.length, 16);
  return Buffer.concat([header, data]);
}

function chunkData(chunk: 'VP8X' | 'VP8L' | 'VP8 ', width: number, height: number): Buffer {
  if (chunk === 'VP8X') {
    // Flags (alpha), three reserved bytes, then the canvas size less one, 24 bits each.
    const data = Buffer.alloc(10);
    data.writeUInt8(0x10, 0);
    data.writeUIntLE(width - 1, 4, 3);
    data.writeUIntLE(height - 1, 7, 3);
    return data;
  }
  if (chunk === 'VP8L') {
    // Signature byte, then width and height less one, 14 bits each.
    const data = Buffer.alloc(5);
    data.writeUInt8(0x2f, 0);
    data.writeUInt32LE((width - 1) | ((height - 1) << 14), 1);
    return data;
  }
  // Frame tag (key frame), start code, then width and height, 14 bits each.
  const data = Buffer.alloc(10);
  data.set([0x9d, 0x01, 0x2a], 3);
  data.writeUInt16LE(width, 6);
  data.writeUInt16LE(height, 8);
  return data;
}
