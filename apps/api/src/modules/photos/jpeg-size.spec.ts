import { jpegSize } from './jpeg-size';

/** SOI, an APPn segment to skip, then a SOF segment of the given marker with a 3 x 2 frame. */
function jpegWithFrame(marker: number): Buffer {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]);
  const sof = Buffer.from([
    0xff,
    marker,
    0x00,
    0x0b,
    0x08,
    0x00,
    0x02, // height
    0x00,
    0x03, // width
    0x01,
    0x01,
    0x11,
    0x00,
  ]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof]);
}

describe('jpegSize', () => {
  it('reads the size from a baseline frame', () => {
    expect(jpegSize(jpegWithFrame(0xc0))).toEqual({ width: 3, height: 2 });
  });

  it('reads the size from a progressive frame', () => {
    expect(jpegSize(jpegWithFrame(0xc2))).toEqual({ width: 3, height: 2 });
  });

  it('skips the markers that look like a frame but are not', () => {
    for (const marker of [0xc4, 0xc8, 0xcc]) expect(jpegSize(jpegWithFrame(marker))).toBeNull();
  });

  it('answers null for a cut buffer', () => {
    const whole = jpegWithFrame(0xc0);
    expect(jpegSize(whole.subarray(0, whole.length - 6))).toBeNull();
    expect(jpegSize(Buffer.from([0xff, 0xd8, 0xff]))).toBeNull();
    expect(jpegSize(Buffer.alloc(0))).toBeNull();
  });

  it('answers null for a PNG', () => {
    expect(
      jpegSize(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
    ).toBeNull();
  });

  it('answers null for a frame of zero size', () => {
    const zero = jpegWithFrame(0xc0);
    zero.writeUInt16BE(0, zero.length - 6);
    expect(jpegSize(zero)).toBeNull();
  });
});
