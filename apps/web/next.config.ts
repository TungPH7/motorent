import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (apps/web/Dockerfile); its files are traced
  // from the repo root, where the workspace packages live.
  output: 'standalone',
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),
  // No "X-Powered-By: Next.js".
  poweredByHeader: false,
  images: {
    // Photos come from the public bucket through /photos (src/app/photos): resized here, as WebP
    // only (AVIF costs too much CPU on the shop's one-core VPS), kept a year (keys never change).
    localPatterns: [{ pathname: '/photos/**' }],
    formats: ['image/webp'],
    minimumCacheTTL: 31_536_000,
  },
  // Automatic memoisation (babel-plugin-react-compiler).
  reactCompiler: true,
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
