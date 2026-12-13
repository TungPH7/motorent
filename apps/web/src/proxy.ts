import createMiddleware from 'next-intl/middleware';
import { routing } from '~/i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Pages only: not the api routes, Next's own files, or files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
