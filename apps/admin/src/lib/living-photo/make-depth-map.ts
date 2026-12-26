import { DEPTH_MAP_MAX_EDGE_PX, type Photo } from '@motorent/contracts/photos';
import { packDepthMap, subjectShare } from './depth-map-png';
import type { Estimator } from './estimators';
import { LivingPhotoError } from './living-photo-error';

/** What the maker is doing, for the screen to name. */
export type MakeStep = 'reading' | 'mask' | 'depth' | 'saving';

/** Below this share of bike pixels the mask model found nothing worth a living photo. */
const MIN_SUBJECT_SHARE = 0.01;

/** Everything the maker needs from the browser and the api (fakes in tests). */
export interface MakeDepthMapDeps {
  readPhoto(id: string): Promise<Blob>;
  /** Pixels of the photo, scaled down so its long edge is at most `maxEdge`. */
  decode(blob: Blob, maxEdge: number): Promise<ImageData>;
  estimators: { mask: Estimator; depth: Estimator };
  encodePng(pixels: Uint8ClampedArray, width: number, height: number): Promise<Blob>;
  upload(id: string, png: Blob): Promise<Photo>;
}

/**
 * Makes the depth map of a model photo and saves it: reads the photo back from the api, scales it to
 * the map size limit, finds the bike, measures depth, packs both into a PNG and uploads it. Reports
 * each step; a cancel (the signal) stops it before the next step and never uploads. Resolves with the
 * photo as the api returns it (now with `depthUrl`).
 */
export async function makeDepthMap(
  photoId: string,
  deps: MakeDepthMapDeps,
  onStep: (step: MakeStep) => void,
  signal: AbortSignal,
): Promise<Photo> {
  signal.throwIfAborted();
  onStep('reading');
  const blob = await deps.readPhoto(photoId);
  signal.throwIfAborted();
  const image = await deps.decode(blob, DEPTH_MAP_MAX_EDGE_PX);
  signal.throwIfAborted();

  onStep('mask');
  const mask = await deps.estimators.mask.run(image);
  signal.throwIfAborted();
  if (subjectShare(mask) < MIN_SUBJECT_SHARE) throw new LivingPhotoError('SUBJECT_NOT_FOUND');

  onStep('depth');
  const depth = await deps.estimators.depth.run(image);
  signal.throwIfAborted();

  onStep('saving');
  const pixels = packDepthMap({ width: image.width, height: image.height, depth, mask });
  const png = await deps.encodePng(pixels, image.width, image.height);
  signal.throwIfAborted();
  return deps.upload(photoId, png);
}
