import { createTranslator } from 'next-intl';
import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { previewPath } from '~/lib/articles/preview-path';
import { readPreview, type PreviewRead } from '~/lib/api/articles-data';
import { PREVIEW_COOKIE, PREVIEW_COOKIE_MAX_AGE_S } from '~/lib/api/preview-cookie';
import { localeFromAcceptLanguage } from '~/lib/i18n/accept-language';
import { loadMessages } from '~/lib/i18n/load-messages';

export const dynamic = 'force-dynamic';

const UNAVAILABLE: PreviewRead = { status: 'unavailable' };

/** Short text in the reader's language (from `Accept-Language`), from the site's own messages. */
async function refusal(
  request: Request,
  status: 401 | 404 | 503,
  key: 'invalid' | 'unavailable',
): Promise<Response> {
  const locale: Locale = localeFromAcceptLanguage(request.headers.get('accept-language'));
  const t = createTranslator({
    locale,
    messages: await loadMessages(locale),
    namespace: 'preview',
  });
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
 * (not in the redirect), then the browser goes to the draft's own page (a guide, a site page or a
 * bike model). A token the api refuses (or none) is a 401; a draft with no page or model to show
 * on is a 404; an api that does not answer is a 503, so "open it again" is told apart from "try
 * again".
 */
export async function GET(request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get('token');
  if (!token) return refusal(request, 401, 'invalid');
  const read = await readPreview(token).catch(() => UNAVAILABLE);
  if (read.status === 'invalid') return refusal(request, 401, 'invalid');
  if (read.status === 'unavailable') return refusal(request, 503, 'unavailable');
  const article = read.article;
  const path = previewPath(article);
  // A draft with no place to show (no page or model named) is a 404.
  if (!path) return refusal(request, 404, 'invalid');
  (await draftMode()).enable();
  (await cookies()).set(PREVIEW_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: serverEnv().SITE_URL.startsWith('https:'),
    maxAge: PREVIEW_COOKIE_MAX_AGE_S,
  });
  redirect(`/${article.locale}${path}`);
}
