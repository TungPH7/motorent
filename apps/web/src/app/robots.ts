import type { MetadataRoute } from 'next';
import { serverEnv } from '~/config/env/server-env';

export const dynamic = 'force-dynamic';

/** Every crawler stays out until SITE_INDEXING is true (§6.10); then they get the sitemap. */
export default function robots(): MetadataRoute.Robots {
  const env = serverEnv();
  return env.SITE_INDEXING
    ? { rules: { userAgent: '*', allow: '/' }, sitemap: `${env.SITE_URL}/sitemap.xml` }
    : { rules: { userAgent: '*', disallow: '/' } };
}
