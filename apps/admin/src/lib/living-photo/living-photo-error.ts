/**
 * Why making a living photo failed in the browser, before or apart from the api:
 * - MODEL_DOWNLOAD_FAILED: a model file could not be downloaded whole (network, Hugging Face down);
 * - MODEL_FAILED: a model could not be loaded or run (WebGPU lost, out of memory, unexpected output);
 * - PHOTO_UNREADABLE: the browser could not decode the photo;
 * - SUBJECT_NOT_FOUND: the mask model found no bike, so the map would hide the whole photo.
 * The api's own refusals arrive as ApiError (`DEPTH_MAP_*`, `NETWORK`); a cancel as an AbortError.
 */
export const LIVING_PHOTO_ERROR_CODES = [
  'MODEL_DOWNLOAD_FAILED',
  'MODEL_FAILED',
  'PHOTO_UNREADABLE',
  'SUBJECT_NOT_FOUND',
] as const;
export type LivingPhotoErrorCode = (typeof LIVING_PHOTO_ERROR_CODES)[number];

/** Whether a value read from elsewhere (a worker's answer) is one of these codes. */
export function isLivingPhotoErrorCode(value: unknown): value is LivingPhotoErrorCode {
  return LIVING_PHOTO_ERROR_CODES.some((code) => code === value);
}

/** A failure of the living photo maker; the screen translates `code`, never `message`. */
export class LivingPhotoError extends Error {
  constructor(
    readonly code: LivingPhotoErrorCode,
    options?: { cause?: unknown },
  ) {
    super(`Living photo ${code}`, options);
    this.name = 'LivingPhotoError';
  }
}
