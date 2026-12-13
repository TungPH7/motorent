import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // `import 'server-only'` throws outside a React Server environment; tests stub it.
      'server-only': fileURLToPath(new URL('./src/testing/stubs/server-only.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    env: {
      API_URL: 'http://api.test',
      SITE_URL: 'https://site.test',
      S3_PUBLIC_BASE_URL: 'https://photos.test/public',
    },
    globals: false,
    setupFiles: ['./src/testing/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    clearMocks: true,
    restoreMocks: true,
    // next-intl ships ESM that imports next/navigation: inline it so the mocks apply.
    server: { deps: { inline: ['next-intl'] } },
  },
});
