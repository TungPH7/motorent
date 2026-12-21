import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { PREVIEW_COOKIE, PREVIEW_EXIT_FALLBACK } from '~/lib/api/preview-cookie';
import { safeSitePath } from '~/lib/site/safe-site-path';

export const dynamic = 'force-dynamic';

/** Leaves a preview: draft mode off, the token dropped, back to `path` when it is on this site. */
export async function GET(request: Request): Promise<Response> {
  (await draftMode()).disable();
  (await cookies()).delete(PREVIEW_COOKIE);
  redirect(safeSitePath(new URL(request.url).searchParams.get('path'), PREVIEW_EXIT_FALLBACK));
}
