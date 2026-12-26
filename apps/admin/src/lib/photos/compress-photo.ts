import { PHOTO_LONG_EDGE_PX } from '@motorent/contracts/photos';
import { PHOTO_JPEG_BACKGROUND, PHOTO_JPEG_QUALITY, PHOTO_WEBP_QUALITY } from '~/config/app-config';

const JPEG_TYPE = 'image/jpeg';
const PNG_TYPE = 'image/png';
const WEBP_TYPE = 'image/webp';

export type DecodePhoto = (photo: Blob, options: ImageBitmapOptions) => Promise<ImageBitmap>;

const decodeInBrowser: DecodePhoto = (photo, options) => createImageBitmap(photo, options);

export interface CompressOptions {
  /** See `longEdgeFor` in ./long-edge. */
  longEdgePx?: number;
  decode?: DecodePhoto;
  /** For a cut-out (an island picture): WebP with alpha, or PNG where WebP cannot be encoded. */
  keepTransparency?: boolean;
}

function encode(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob === null ? reject(new Error('The photo could not be encoded.')) : resolve(blob),
      type,
      quality,
    );
  });
}

/** A browser that cannot encode WebP (Safari) answers another type: ask for a PNG outright. */
async function encodeWithAlpha(canvas: HTMLCanvasElement): Promise<Blob> {
  const webp = await encode(canvas, WEBP_TYPE, PHOTO_WEBP_QUALITY);
  return webp.type === WEBP_TYPE ? webp : encode(canvas, PNG_TYPE);
}

/**
 * A photo as a JPEG (or, keeping its transparency, a WebP or PNG) whose long edge is at most
 * `longEdgePx` (§6.8), turned upright. Drawing it
 * on a canvas drops all of its EXIF, GPS included; read the capture time before (`readTakenAt`).
 */
export async function compressPhoto(
  file: Blob,
  {
    longEdgePx = PHOTO_LONG_EDGE_PX,
    decode = decodeInBrowser,
    keepTransparency = false,
  }: CompressOptions = {},
): Promise<Blob> {
  const bitmap = await decode(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, longEdgePx / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('This browser cannot draw the photo.');
    if (!keepTransparency) {
      context.fillStyle = PHOTO_JPEG_BACKGROUND;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await (keepTransparency
      ? encodeWithAlpha(canvas)
      : encode(canvas, JPEG_TYPE, PHOTO_JPEG_QUALITY));
  } finally {
    bitmap.close();
  }
}
