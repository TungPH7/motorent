import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { appBuild } from './vite-plugins/app-build.ts';

/** Where `pnpm --filter @motorent/api start:dev` listens; the dev server proxies /api to it. */
const API_DEV_ORIGIN = 'http://localhost:3000';

const FAVICON_PATH = '/favicon.svg';

/**
 * Serves (dev) and emits (build) the logo of @motorent/brand as /favicon.svg, so the brand file
 * keeps a single home instead of a copy in public/.
 */
function brandFavicon(): Plugin {
  const require = createRequire(import.meta.url);
  const source = () => readFileSync(require.resolve('@motorent/brand/logo/logo-mark.svg'));
  return {
    name: 'motorent-brand-favicon',
    configureServer(server) {
      server.middlewares.use(FAVICON_PATH, (_req, res) => {
        res.setHeader('Content-Type', 'image/svg+xml');
        res.end(source());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: FAVICON_PATH.slice(1), source: source() });
    },
  };
}

export default defineConfig({
  plugins: [react(), brandFavicon(), appBuild()],
  resolve: {
    alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    proxy: { '/api': API_DEV_ORIGIN },
  },
  // Module workers (the living photo's inference worker): its onnxruntime is a dynamic import
  // and reads import.meta.url, which the default iife format cannot split or provide.
  worker: { format: 'es' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'vite-plugins/**/*.test.ts'],
    // Not the shop's zone: every test shows the screens never depend on the device's clock zone.
    env: { TZ: 'America/New_York' },
    // Forms typed key by key run long when every test file runs at once on a busy machine.
    testTimeout: 15_000,
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
