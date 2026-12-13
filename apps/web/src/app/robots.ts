import type { MetadataRoute } from 'next';
import { serverEnv } from '~/config/env/server-env';

export const dynamic = 'force-dynamic';

/** Every crawler stays out until SITE_INDEXING is true (§6.10); plan 3 adds the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return serverEnv().SITE_INDEXING
    ? { rules: { userAgent: '*', allow: '/' } }
    : { rules: { userAgent: '*', disallow: '/' } };
}
