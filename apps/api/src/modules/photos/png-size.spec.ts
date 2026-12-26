import { pngSize } from './png-size';
import { pngBytes } from '../../../test/support/png';

describe('pngSize', () => {
  it('reads the size from the IHDR chunk', () => {
    expect(pngSize(pngBytes(4, 3))).toEqual({ width: 4, height: 3 });
  });

  it('answers null for a JPEG', () => {
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40)]);
    expect(pngSize(jpeg)).toBeNull();
  });

  it('answers null for an empty buffer and a PNG cut after the signature', () => {
    expect(pngSize(Buffer.alloc(0))).toBeNull();
    expect(pngSize(pngBytes(4, 3).subarray(0, 8))).toBeNull();
  });

  it('answers null for a frame of zero size', () => {
    expect(pngSize(pngBytes(0, 3))).toBeNull();
  });

  it('answers null for an edge past 2^31 - 1, which the photo table cannot hold', () => {
    const LARGEST_EDGE = 0x7fffffff;
    expect(pngSize(pngBytes(LARGEST_EDGE, 3))).toEqual({ width: LARGEST_EDGE, height: 3 });
    expect(pngSize(pngBytes(LARGEST_EDGE + 1, 3))).toBeNull();
    expect(pngSize(pngBytes(4, 0xffffffff))).toBeNull();
  });
});
