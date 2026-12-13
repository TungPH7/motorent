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

/** The public bucket's address for a key, however the base is written. */
export function publicPhotoUrl(publicBaseUrl: string, key: string): string {
  return `${publicBaseUrl.replace(/\/+$/, '')}/${key}`;
}

/** The key of a photo the api lists (`${S3_PUBLIC_BASE_URL}/<key>`) if the site may serve it. */
export function publicPhotoKey(url: string, publicBaseUrl: string | undefined): string | null {
  if (!publicBaseUrl) return null;
  const base = publicPhotoUrl(publicBaseUrl, '');
  if (!url.startsWith(base)) return null;
  const key = url.slice(base.length);
  return isPublicPhotoKey(key) ? key : null;
}

/**
 * The site's own path for a photo the api lists (`${S3_PUBLIC_BASE_URL}/<key>` → `/photos/<key>`),
 * so the browser loads it from the site, resized by Next; null for anything else.
 */
export function photoPath(url: string, publicBaseUrl: string | undefined): string | null {
  const key = publicPhotoKey(url, publicBaseUrl);
  return key === null ? null : `/photos/${key}`;
}
