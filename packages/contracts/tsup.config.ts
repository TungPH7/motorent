import { readdirSync } from 'node:fs';
import { defineConfig } from 'tsup';

// One entry per source module (no index/barrel): each becomes a subpath export `@motorent/contracts/<name>`.
const entry = readdirSync('src')
  .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
  .map((file) => `src/${file}`);

export default defineConfig({
  entry,
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  target: 'es2023',
});
