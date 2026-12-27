import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { STATIC_SECURITY_HEADERS } from './src/config/security-headers';

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (apps/web/Dockerfile); its files are traced
  // from the repo root, where the workspace packages live.
  output: 'standalone',
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),
  // The living photo package ships TypeScript source (no build step).
  transpilePackages: ['@motorent/living-photo'],
  // No "X-Powered-By: Next.js".
  poweredByHeader: false,
  images: {
    // Photos come from the public bucket through /photos (src/app/photos): resized here, as WebP
    // only (AVIF costs too much CPU on the shop's one-core VPS), kept a year (keys never change).
    localPatterns: [{ pathname: '/photos/**' }],
    // A video's cover (lib/articles/youtube): YouTube's still, resized here like a photo.
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/*/hqdefault.jpg' },
    ],
    formats: ['image/webp'],
    minimumCacheTTL: 31_536_000,
  },
  // The proxy adds the CSP (it depends on SITE_URL) to pages; these go on every path, also those
  // the proxy skips.
  headers: () =>
    Promise.resolve([
      {
        source: '/:path*',
        headers: Object.entries(STATIC_SECURITY_HEADERS).map(([key, value]) => ({ key, value })),
      },
    ]),
  // IndexNow reads the key at the site's root (/<key>.txt), which lets it accept every page of
  // the host; the key is set at run time (INDEXNOW_KEY), so a route answers for it.
  rewrites: () =>
    Promise.resolve([
      { source: '/:key([A-Za-z0-9-]{8,128}).txt', destination: '/api/indexnow/:key' },
    ]),
  // Automatic memoisation (babel-plugin-react-compiler).
  reactCompiler: true,
  experimental: {
    // The cost-based CSS chunking: the home page's own styles (hero, islands) stay in a stylesheet
    // of their own instead of the one every page loads. With the default chunking they joined it,
    // the home page loaded four stylesheets of which that one needed a second round trip in
    // Lighthouse's mobile simulation, and the first paint came 150 ms later (CI run 52005726077).
    // Checked after every build: scripts/check-stylesheets.mjs.
    cssChunking: 'graph',
  },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
