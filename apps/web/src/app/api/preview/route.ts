import { createTranslator, type Messages } from 'next-intl';
import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { readPreview, type PreviewRead } from '~/lib/api/articles-data';
import { PREVIEW_COOKIE, PREVIEW_COOKIE_MAX_AGE_S } from '~/lib/api/preview-cookie';
import { localeFromAcceptLanguage } from '~/lib/i18n/accept-language';

export const dynamic = 'force-dynamic';

const UNAVAILABLE: PreviewRead = { status: 'unavailable' };

/** Short text in the reader's language (from `Accept-Language`), from the site's own messages. */
async function refusal(
  request: Request,
  status: 401 | 503,
  key: 'invalid' | 'unavailable',
): Promise<Response> {
  const locale: Locale = localeFromAcceptLanguage(request.headers.get('accept-language'));
  const imported = (await import(`../../../../messages/${locale}.json`)) as { default: Messages };
  const t = createTranslator({ locale, messages: imported.default, namespace: 'preview' });
  return new Response(t(key), {
    status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'content-language': locale,
      'cache-control': 'no-store',
    },
  });
}

/**
 * Opens a preview: the api's signed token turns draft mode on and is kept in an httpOnly cookie
 * (not in the redirect), then the browser goes to the draft's own page. A token the api refuses
 * (or none) is a 401; an api that does not answer is a 503, so "open it again" is told apart from
 * "try again".
 */
export async function GET(request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get('token');
  if (!token) return refusal(request, 401, 'invalid');
  const read = await readPreview(token).catch(() => UNAVAILABLE);
  if (read.status === 'invalid') return refusal(request, 401, 'invalid');
  if (read.status === 'unavailable') return refusal(request, 503, 'unavailable');
  const article = read.article;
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
