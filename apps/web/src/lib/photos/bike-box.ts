import 'server-only';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import sharp from 'sharp';
import { serverEnv } from '~/config/env/server-env';
import { KeyedLastGoodReader } from '~/lib/api/keyed-last-good-reader';
import { maskBox, type MaskBox } from './mask-box';
import { publicPhotoKey, publicPhotoUrl } from './photo-path';

/** A page waits no longer than this for a map it has not measured yet. */
const MAP_TIMEOUT_MS = 2_000;
const RETRY_AFTER_MS = 30_000;

/** A photo's key never gets new content: one reading is good for the life of the process. */
const reader = new KeyedLastGoodReader<{ box: MaskBox | null }>({
  label: 'depth map',
  freshForMs: Number.POSITIVE_INFINITY,
  retryAfterMs: RETRY_AFTER_MS,
});

async function measure(url: string): Promise<{ box: MaskBox | null }> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(MAP_TIMEOUT_MS),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`answered ${response.status}`);
  const { data, info } = await sharp(await response.arrayBuffer())
    .ensureAlpha()
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { box: maskBox(data, info.width, info.height) };
}

/**
 * Where the bike stands in its photo, read from the photo's depth map (as the api lists it) once
 * per process: the photos leave different margins, and a poster sets the bike itself, not its
 * photo, in place. Null without a map, or while it cannot be read: the page shows the photo whole.
 */
export async function bikeBox(depthUrl: string | null): Promise<MaskBox | null> {
  const base = serverEnv().S3_PUBLIC_BASE_URL;
  if (depthUrl === null || !base) return null;
  const key = publicPhotoKey(depthUrl, base);
  if (key === null) return null;
  const answer = await reader.get(key, () => measure(publicPhotoUrl(base, key)));
  return answer?.box ?? null;
}

/** Where each model's bike stands in its cover photo, by slug. */
export async function bikeBoxes(
  models: readonly Pick<PublicBikeModel, 'slug' | 'photos'>[],
): Promise<Record<string, MaskBox | null>> {
  const boxes = await Promise.all(
    models.map(
      async ({ slug, photos }) => [slug, await bikeBox(photos[0]?.depthUrl ?? null)] as const,
    ),
  );
  return Object.fromEntries<MaskBox | null>(boxes);
}
