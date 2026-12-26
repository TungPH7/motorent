import { fitLongEdge } from './depth-map-png';
import { LivingPhotoError } from './living-photo-error';

const PNG_TYPE = 'image/png';

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * The pixels of a photo, upright (EXIF orientation applied, as browsers show it) and scaled down so
 * its long edge is at most `maxEdge`. PHOTO_UNREADABLE when the browser cannot decode it.
 */
export async function decodePhoto(blob: Blob, maxEdge: number): Promise<ImageData> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch (cause) {
    throw new LivingPhotoError('PHOTO_UNREADABLE', { cause });
  }
  try {
    const { width, height } = fitLongEdge(bitmap.width, bitmap.height, maxEdge);
    const context = canvasOf(width, height).getContext('2d', { willReadFrequently: true });
    if (context === null) throw new LivingPhotoError('PHOTO_UNREADABLE');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, width, height);
    return context.getImageData(0, 0, width, height);
  } finally {
    bitmap.close();
  }
}

/**
 * RGBA pixels as a PNG. The canvas keeps colours premultiplied, so where alpha is 0 the stored depth
 * becomes 0 and a faint edge keeps fewer depth levels: the renderer reads depth × mask, so it is
 * the same picture. A failure here is a browser fault: a plain Error (the screen shows UNKNOWN).
 */
export async function encodePng(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Promise<Blob> {
  const canvas = canvasOf(width, height);
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('This browser cannot draw the depth map.');
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (png) =>
        png === null ? reject(new Error('The depth map could not be encoded.')) : resolve(png),
      PNG_TYPE,
    );
  });
}
