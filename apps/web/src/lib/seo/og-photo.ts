import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { publicPhotoKey, publicPhotoUrl } from '~/lib/photos/photo-path';

/** A social network waits a few seconds for an image: past this, the card has no photo. */
const OG_PHOTO_TIMEOUT_MS = 3_000;
/** Photos next/og can draw. */
const DRAWABLE = new Set(['image/jpeg', 'image/png']);

/**
 * The model's first photo, read from the public bucket and inlined as a data URL for next/og;
 * null when there is none, it is not public, or the bucket does not answer with an image.
 */
export async function ogPhotoDataUrl(
  model: PublicBikeModel,
  publicBaseUrl: string | undefined,
): Promise<string | null> {
  const first = model.photos[0];
  const key = first ? publicPhotoKey(first.url, publicBaseUrl) : null;
  if (!key || !publicBaseUrl) return null;
  try {
    const response = await fetch(publicPhotoUrl(publicBaseUrl, key), {
      signal: AbortSignal.timeout(OG_PHOTO_TIMEOUT_MS),
      cache: 'no-store',
    });
    const type = response.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
    if (!response.ok || !DRAWABLE.has(type)) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return `data:${type};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
}
