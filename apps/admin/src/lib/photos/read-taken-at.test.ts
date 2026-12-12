import { describe, expect, it } from 'vitest';
import { buildExifJpeg, plainJpeg } from '~/testing/build-exif-jpeg';
import { readTakenAt } from './read-taken-at';

const blobOf = (bytes: Uint8Array<ArrayBuffer>) => new Blob([bytes], { type: 'image/jpeg' });

describe('readTakenAt', () => {
  it('reads a capture time without offset on the shop clock (Da Nang)', async () => {
    const photo = blobOf(buildExifJpeg({ dateTimeOriginal: '2026:12:20 09:15:00' }));
    await expect(readTakenAt(photo)).resolves.toBe('2026-12-20T02:15:00.000Z');
  });

  it('uses the offset the camera wrote when there is one', async () => {
    const photo = blobOf(
      buildExifJpeg({ dateTimeOriginal: '2026:12:20 09:15:00', offsetTimeOriginal: '+09:00' }),
    );
    await expect(readTakenAt(photo)).resolves.toBe('2026-12-20T00:15:00.000Z');
  });

  it('knows no capture time for a photo without EXIF, or a file that is no photo', async () => {
    await expect(readTakenAt(blobOf(plainJpeg()))).resolves.toBeNull();
    await expect(readTakenAt(new Blob(['not a photo']))).resolves.toBeNull();
  });
});
