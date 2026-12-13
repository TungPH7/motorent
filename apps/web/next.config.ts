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
  // Automatic memoisation (babel-plugin-react-compiler).
  reactCompiler: true,
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
