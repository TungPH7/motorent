import { defineConfig, devices } from '@playwright/test';

/** The stack of infra/compose.local.yaml; E2E_BASE_URL points the tests elsewhere. */
const DEFAULT_BASE_URL = 'http://127.0.0.1:8080';
/**
 * WebKit on a Windows dev machine runs each step two to four times slower than Chromium, more so
 * with every worker busy: the longest flow (a bike, two holds, the calendar) takes 18 s on Chromium.
 */
const WEBKIT_TEST_TIMEOUT_MS = 120_000;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  // No retries: a retry signs in again and would run into the login rate limit (5 per minute per IP).
  retries: 0,
  // Two browsers, every worker busy and the Docker stack on one machine: a screen can take over
  // the default 5 s to show what the api just saved.
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? DEFAULT_BASE_URL,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
    // The flows, not the motion: entrances would only make every click wait (motion is checked by eye).
    contextOptions: { reducedMotion: 'reduce' },
  },
  // Staff use iPhones, so WebKit runs next to Chromium.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', timeout: WEBKIT_TEST_TIMEOUT_MS, use: { ...devices['Desktop Safari'] } },
  ],
});
