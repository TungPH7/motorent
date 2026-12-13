import { serverEnv } from '~/config/env/server-env';

export const dynamic = 'force-dynamic';

/**
 * IndexNow's key file: /<key>.txt (rewritten here by next.config) answers with the key, so search
 * engines know the pages we report are ours. Any other key, or none set, is a 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
): Promise<Response> {
  const key = serverEnv().INDEXNOW_KEY;
  if (!key || (await params).key !== key) {
    return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
  }
  return new Response(key, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}
