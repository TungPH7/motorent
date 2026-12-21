import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { serverEnv } from '~/config/env/server-env';
import { ROUTES } from '~/config/routes';
import { getPreview } from '~/lib/api/articles-data';
import { PREVIEW_COOKIE, PREVIEW_COOKIE_MAX_AGE_S } from '~/lib/api/preview-cookie';

export const dynamic = 'force-dynamic';

/** A plain-text answer for a link the api did not sign (or one that has run out). */
const REFUSED = 'Preview link is not valid';

/**
 * Opens a preview: the api's signed token turns draft mode on and is kept in an httpOnly cookie
 * (not in the redirect), then the browser goes to the draft's own page. A bad token is a 401.
 */
export async function GET(request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get('token');
  const article = token ? await getPreview(token) : null;
  if (!token || !article) {
    return new Response(REFUSED, {
      status: 401,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  (await draftMode()).enable();
  (await cookies()).set(PREVIEW_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: serverEnv().SITE_URL.startsWith('https:'),
    maxAge: PREVIEW_COOKIE_MAX_AGE_S,
  });
  redirect(`/${article.locale}${ROUTES.guide(article.slug)}`);
}
