import { serverEnv } from '~/config/env/server-env';
import { isPublicPhotoKey, publicPhotoUrl } from '~/lib/photos/photo-path';

export const dynamic = 'force-dynamic';

/** A photo's key never gets new content (the api names it by the phone's id): cache for a year. */
const IMMUTABLE = 'public, max-age=31536000, immutable';
const PHOTO_TIMEOUT_MS = 5_000;

const notFound = () =>
  new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });

/**
 * A photo of the public bucket, served from the site's own origin so Next's image optimiser can
 * resize it and the CSP needs no outside origin. Only the public folders, never a private one.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
): Promise<Response> {
  const key = (await params).key.join('/');
  const base = serverEnv().S3_PUBLIC_BASE_URL;
  if (!base || !isPublicPhotoKey(key)) return notFound();
  let upstream: Response;
  try {
    upstream = await fetch(publicPhotoUrl(base, key), {
      signal: AbortSignal.timeout(PHOTO_TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch {
    return new Response(null, { status: 502, headers: { 'cache-control': 'no-store' } });
  }
  if (upstream.status === 404 || upstream.status === 403) return notFound();
  if (!upstream.ok || !upstream.body) {
    return new Response(null, { status: 502, headers: { 'cache-control': 'no-store' } });
  }
  return new Response(upstream.body, {
    headers: {
      'content-type': upstream.headers.get('content-type') ?? 'image/jpeg',
      'cache-control': IMMUTABLE,
      'x-content-type-options': 'nosniff',
    },
  });
}
