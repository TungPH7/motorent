import createMiddleware from 'next-intl/middleware';
import { type NextRequest, NextResponse } from 'next/server';
import { serverEnv } from '~/config/env/server-env';
import { defaultLocale, isLocale } from '~/config/i18n';
import { securityHeaders } from '~/config/security-headers';
import { routing } from '~/i18n/routing';

const handleI18nRouting = createMiddleware(routing);

/** `/` moves to `/en` for good (§6.6.2): search engines gather its signals on `/en`. */
const PERMANENT_REDIRECT = 308;

/**
 * Routes by language (Next 16 calls middleware "proxy"):
 * - `/` answers 308 to `/en`, keeping the query (utm, gclid); the language is never guessed;
 * - a first segment that is not one of the six languages (`/de`, `/EN`) is rewritten to
 *   `/en/<path>`, where no page matches, so the English 404 answers with a real 404;
 * - anything else goes through next-intl.
 * Routing only, never a security boundary (CVE-2025-29927). Every answer also carries the security
 * headers, built here because they depend on the running server's settings (SITE_URL, photos).
 */
export default function proxy(request: NextRequest): NextResponse {
  const response = route(request);
  const env = serverEnv();
  const headers = securityHeaders({
    https: env.SITE_URL.startsWith('https:'),
    dev: process.env.NODE_ENV === 'development',
    photoOrigins: env.PHOTO_ORIGINS,
  });
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  return response;
}

function route(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  if (pathname === '/') {
    const target = request.nextUrl.clone();
    target.pathname = `/${defaultLocale}`;
    return NextResponse.redirect(target, PERMANENT_REDIRECT);
  }
  const firstSegment = pathname.split('/')[1] ?? '';
  if (!isLocale(firstSegment)) {
    const target = request.nextUrl.clone();
    target.pathname = `/${defaultLocale}${pathname}`;
    return NextResponse.rewrite(target);
  }
  return handleI18nRouting(request);
}

export const config = {
  // Pages only: not the api routes, Next's own files, or files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
