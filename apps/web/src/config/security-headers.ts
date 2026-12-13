export interface SecurityHeaderOptions {
  /** The site is served over https (SITE_URL): the browser may upgrade and pin it. */
  https: boolean;
  /** `next dev`: React's dev build evaluates code and hot reload uses a websocket. */
  dev: boolean;
  /** Where photos load from (the public S3 bucket), as A2's PHOTO_ORIGINS. */
  photoOrigins: readonly string[];
}

/** Two years, as browsers' preload lists ask; set only on an https site. */
const HSTS_MAX_AGE_SECONDS = 63_072_000;

/**
 * The page's content security policy. Inline scripts stay allowed: Next streams its data in
 * inline scripts and the theme script runs before paint, and a nonce would need the request's
 * CSP on every Next script; the site renders no visitor's HTML, so the risk this leaves is small.
 * upgrade-insecure-requests only over https: on plain http (the local stack) WebKit fails
 * every request it upgrades.
 */
function contentSecurityPolicy({ https, dev, photoOrigins }: SecurityHeaderOptions): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'unsafe-inline'${dev ? ` 'unsafe-eval'` : ''}`,
    `style-src 'self' 'unsafe-inline'`,
    ['img-src', `'self'`, 'data:', ...photoOrigins].join(' '),
    `font-src 'self'`,
    `connect-src 'self'${dev ? ' ws: wss:' : ''}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(https ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

/** The headers every page answers with. */
export function securityHeaders(options: SecurityHeaderOptions): Record<string, string> {
  return {
    'Content-Security-Policy': contentSecurityPolicy(options),
    ...(options.https
      ? { 'Strict-Transport-Security': `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains` }
      : {}),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  };
}
