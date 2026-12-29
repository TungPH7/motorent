import { GOOGLE_MAPS_ORIGIN } from './map';
import { YOUTUBE_EMBED_ORIGIN } from '../lib/articles/youtube';

/**
 * Google's tag, analytics and Ads origins (GA4 and Google Ads: Content Security Policy guides).
 * The remarketing tag loads as a script from googleads.g.doubleclick.net, which the guide does not
 * list: blocked, gtag falls back to an image. Remarketing also calls Google's own domain of the
 * visitor's country, and a policy must name each one: only Vietnam's is here, where the shop is.
 */
const GOOGLE_TAG_ORIGINS = {
  script: [
    'https://*.googletagmanager.com',
    'https://www.googleadservices.com',
    'https://googleads.g.doubleclick.net',
    'https://www.google.com',
  ],
  img: [
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    'https://*.googletagmanager.com',
    'https://*.g.doubleclick.net',
    'https://*.google.com',
    'https://www.google.com.vn',
    'https://www.googleadservices.com',
    'https://pagead2.googlesyndication.com',
  ],
  connect: [
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    'https://*.googletagmanager.com',
    'https://*.g.doubleclick.net',
    'https://*.google.com',
    'https://www.google.com.vn',
    'https://www.googleadservices.com',
    'https://pagead2.googlesyndication.com',
    'https://ad.doubleclick.net',
  ],
  frame: ['https://td.doubleclick.net', 'https://www.googletagmanager.com'],
} as const;

/**
 * Where the question slip of the FAQ sends its form without JavaScript: WhatsApp's short address,
 * which redirects to the other one. Chromium holds a form's redirects to the policy too.
 */
const WHATSAPP_FORM_ORIGINS = ['https://wa.me', 'https://api.whatsapp.com'] as const;

export interface SecurityHeaderOptions {
  /** The site is served over https (SITE_URL): the browser may upgrade and pin it. */
  https: boolean;
  /** `next dev`: React's dev build evaluates code and hot reload uses a websocket. */
  dev: boolean;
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
function contentSecurityPolicy({ https, dev }: SecurityHeaderOptions): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'unsafe-inline'${dev ? ` 'unsafe-eval'` : ''} ${GOOGLE_TAG_ORIGINS.script.join(' ')}`,
    `style-src 'self' 'unsafe-inline'`,
    // Photos come through the site itself: /photos and Next's image optimiser. Google's tag
    // sends its pixels. The list is only what may be loaded: it is there whether or not the shop has
    // set measurement ids.
    `img-src 'self' data: ${GOOGLE_TAG_ORIGINS.img.join(' ')}`,
    `font-src 'self'`,
    `connect-src 'self'${dev ? ' ws: wss:' : ''} ${GOOGLE_TAG_ORIGINS.connect.join(' ')}`,
    // Videos play in YouTube's privacy-enhanced player, maps are Google's; Google's tag frames its
    // conversion page.
    `frame-src ${YOUTUBE_EMBED_ORIGIN} ${GOOGLE_MAPS_ORIGIN} ${GOOGLE_TAG_ORIGINS.frame.join(' ')}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self' ${WHATSAPP_FORM_ORIGINS.join(' ')}`,
    `frame-ancestors 'none'`,
    ...(https ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

/**
 * The headers that do not depend on the environment: next.config sends them on every path, those
 * the proxy skips included (api routes, files, Next's own 404).
 */
export const STATIC_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
} as const;

/** The headers every page answers with. */
export function securityHeaders(options: SecurityHeaderOptions): Record<string, string> {
  return {
    'Content-Security-Policy': contentSecurityPolicy(options),
    ...(options.https
      ? { 'Strict-Transport-Security': `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains` }
      : {}),
    ...STATIC_SECURITY_HEADERS,
  };
}
