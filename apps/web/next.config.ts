import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // Dynamic by default; data is cached explicitly with 'use cache', cacheLife and cacheTag.
  cacheComponents: true,
  // Automatic memoisation (babel-plugin-react-compiler).
  reactCompiler: true,
  // pino is required at run time, not bundled (Turbopack and its worker threads: vercel/next.js#86099).
  serverExternalPackages: ['pino'],
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
