import { webpSize } from './webp-size';
import { webpBytes } from '../../../test/support/webp';

describe('webpSize', () => {
  it.each(['VP8X', 'VP8L', 'VP8 '] as const)('reads the size from a %s chunk', (chunk) => {
    expect(webpSize(webpBytes(chunk, 1600, 1200))).toEqual({ width: 1600, height: 1200 });
  });

  it.each(['VP8X', 'VP8L', 'VP8 '] as const)('answers null for a cut %s file', (chunk) => {
    const whole = webpBytes(chunk, 1600, 1200);
    expect(webpSize(whole.subarray(0, whole.length - 1))).toBeNull();
  });

  it('answers null for an empty buffer, a PNG and an unknown first chunk', () => {
    expect(webpSize(Buffer.alloc(0))).toBeNull();
    expect(webpSize(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBeNull();
    const unknown = webpBytes('VP8X', 4, 3);
    unknown.write('ALPH', 12, 'ascii');
    expect(webpSize(unknown)).toBeNull();
  });

  it('answers null for a lossy or lossless frame without its start code', () => {
    const lossy = webpBytes('VP8 ', 4, 3);
    lossy.writeUInt8(0, 23);
    expect(webpSize(lossy)).toBeNull();
    const lossless = webpBytes('VP8L', 4, 3);
    lossless.writeUInt8(0, 20);
    expect(webpSize(lossless)).toBeNull();
  });
});
