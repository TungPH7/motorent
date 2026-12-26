import { defineConfig } from 'vitest/config';

// Node by default (the maths is pure); a test that needs the DOM opts into jsdom in its first line.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    restoreMocks: true,
  },
});
