import { PHOTO_LONG_EDGE_PX } from '@motorent/contracts/photos';
import { PHOTO_JPEG_QUALITY } from '~/config/app-config';

const JPEG_TYPE = 'image/jpeg';

export type DecodePhoto = (photo: Blob, options: ImageBitmapOptions) => Promise<ImageBitmap>;

const decodeInBrowser: DecodePhoto = (photo, options) => createImageBitmap(photo, options);

export interface CompressOptions {
  /** See `longEdgeFor` in ./long-edge. */
  longEdgePx?: number;
  decode?: DecodePhoto;
}

/**
 * A photo as a JPEG whose long edge is at most `longEdgePx` (§6.8), turned upright. Drawing it
 * on a canvas drops all of its EXIF, GPS included; read the capture time before (`readTakenAt`).
 */
export async function compressPhoto(
  file: Blob,
  { longEdgePx = PHOTO_LONG_EDGE_PX, decode = decodeInBrowser }: CompressOptions = {},
): Promise<Blob> {
  const bitmap = await decode(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, longEdgePx / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('This browser cannot draw the photo.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob === null ? reject(new Error('The photo could not be encoded.')) : resolve(blob),
        JPEG_TYPE,
        PHOTO_JPEG_QUALITY,
      );
    });
  } finally {
    bitmap.close();
  }
}
