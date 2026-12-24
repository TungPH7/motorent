import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/**
 * The measurement spec alone, on A1 started with SITE_INDEXING=true and the test ids set
 * (scripts/measurement-ids.mjs). The normal run (playwright.config.ts) skips this spec.
 */
export default defineConfig({
  ...base,
  testIgnore: [],
  testMatch: /measurement\.spec\.ts$/,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
