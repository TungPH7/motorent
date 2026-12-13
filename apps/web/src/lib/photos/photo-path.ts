/** The only folders of the public bucket the site serves: bike model photos and the shop's QR. */
export const PHOTO_KEY_PREFIXES = ['bike-models/', 'shop/'] as const;

const SAFE_KEY = /^[A-Za-z0-9._/-]+$/;

/** A key the site may serve: in a public folder, plain characters, no empty or parent segment. */
export function isPublicPhotoKey(key: string): boolean {
  if (!SAFE_KEY.test(key) || !PHOTO_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return false;
  }
  return key.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..');
}

/**
 * The site's own path for a photo the api lists (`${S3_PUBLIC_BASE_URL}/<key>` → `/photos/<key>`),
 * so the browser loads it from the site, resized by Next; null for anything else.
 */
export function photoPath(url: string, publicBaseUrl: string | undefined): string | null {
  if (!publicBaseUrl) return null;
  const base = `${publicBaseUrl.replace(/\/+$/, '')}/`;
  if (!url.startsWith(base)) return null;
  const key = url.slice(base.length);
  return isPublicPhotoKey(key) ? `/photos/${key}` : null;
}
