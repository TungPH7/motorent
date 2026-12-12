import { isJpeg, storageKeyFor } from './photos.rules';

describe('photo rules', () => {
  it('knows a JPEG by its first three bytes, whatever its name says', () => {
    expect(isJpeg(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(isJpeg(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(false);
    expect(isJpeg(Buffer.from([0xff, 0xd8]))).toBe(false);
  });

  it('files photos by owner, named by the id the phone made', () => {
    expect(storageKeyFor('CONTRACT', 'c1', 'u1')).toBe('contracts/c1/u1.jpg');
    expect(storageKeyFor('DRIVER', 'd1', 'u1')).toBe('drivers/d1/u1.jpg');
    expect(storageKeyFor('BIKE_MODEL', 'm1', 'u1')).toBe('bike-models/m1/u1.jpg');
  });
});
