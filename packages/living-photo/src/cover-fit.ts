export interface Size {
  width: number;
  height: number;
}

export interface UvTransform {
  /** Photo UV = offset + frame UV × scale (both axes from the top left). */
  scale: [number, number];
  offset: [number, number];
}

const WHOLE_PHOTO: UvTransform = { scale: [1, 1], offset: [0, 0] };

/**
 * The part of the photo that CSS `object-fit: cover; object-position: center` shows in the frame,
 * as a UV transform, so the canvas crops exactly like the still image it replaces.
 */
export function coverUv(frame: Size, image: Size): UvTransform {
  if (frame.width <= 0 || frame.height <= 0 || image.width <= 0 || image.height <= 0) {
    return { scale: [...WHOLE_PHOTO.scale], offset: [...WHOLE_PHOTO.offset] };
  }
  const frameRatio = frame.width / frame.height;
  const imageRatio = image.width / image.height;
  if (frameRatio < imageRatio) {
    // The frame is narrower: full height, the sides cropped.
    const visible = frameRatio / imageRatio;
    return { scale: [visible, 1], offset: [(1 - visible) / 2, 0] };
  }
  // The frame is wider (or the same): full width, the top and bottom cropped.
  const visible = imageRatio / frameRatio;
  return { scale: [1, visible], offset: [0, (1 - visible) / 2] };
}
