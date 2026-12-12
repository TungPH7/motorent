import { defineConfig, devices } from '@playwright/test';

/** The stack of infra/compose.local.yaml; E2E_BASE_URL points the tests elsewhere. */
const DEFAULT_BASE_URL = 'http://127.0.0.1:8080';
/** WebKit on a Windows dev machine runs each step two to four times slower than Chromium. */
const WEBKIT_TEST_TIMEOUT_MS = 60_000;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  // No retries: a retry signs in again and would run into the login rate limit (5 per minute per IP).
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? DEFAULT_BASE_URL,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
  },
  // Staff use iPhones, so WebKit runs next to Chromium.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', timeout: WEBKIT_TEST_TIMEOUT_MS, use: { ...devices['Desktop Safari'] } },
  ],
});
