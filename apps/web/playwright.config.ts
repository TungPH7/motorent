import { defineConfig, devices } from '@playwright/test';

/** A1 of the stack of infra/compose.local.yaml; E2E_BASE_URL points the tests elsewhere. */
const DEFAULT_BASE_URL = 'http://127.0.0.1:3000';
/** WebKit and Firefox on a Windows dev machine run each step two to four times slower. */
const SLOW_BROWSER_TIMEOUT_MS = 60_000;

export default defineConfig({
  testDir: './e2e',
  // Needs A1 with SITE_INDEXING=true and the test ids: playwright.measurement.config.ts runs it.
  testIgnore: /measurement\.spec\.ts$/,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  // Sets the shop's chat channels and phone through the api, and puts the old ones back after.
  globalSetup: './e2e/support/global-setup.ts',
  globalTimeout: process.env.CI ? 20 * 60_000 : 0,
  timeout: 30_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? DEFAULT_BASE_URL,
    locale: 'en-US',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', timeout: SLOW_BROWSER_TIMEOUT_MS, use: { ...devices['Desktop Safari'] } },
    { name: 'firefox', timeout: SLOW_BROWSER_TIMEOUT_MS, use: { ...devices['Desktop Firefox'] } },
  ],
});
