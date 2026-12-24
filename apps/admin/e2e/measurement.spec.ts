import type { MeasurementSettings } from '@motorent/contracts/measurement';
import { CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import type { Page } from '@playwright/test';
import { expect, test } from './support/csp-test';
import { requiredEnv } from './support/env';
import { signIn } from './support/rental';

const GA4_ID = 'G-E2E12345';
const NAVER_CODE = 'e2e-naver-code-1234';
const BAD_ADS_ID = 'AW-12';

const save = (page: Page) => page.getByRole('button', { name: 'Lưu', exact: true }).click();

test('the owner saves the GA4 and Naver codes and sees them after a reload; a bad Ads id is refused', async ({
  page,
  browserName,
}) => {
  // Both browsers save the same whole form; one browser keeps the run free of a settings race.
  test.skip(browserName !== 'chromium', 'The measurement ids are shared by both browsers.');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/settings/measurement');
  await signIn(page, 'chu', requiredEnv('E2E_OWNER_PASSWORD'));
  const ga4 = page.getByLabel('GA4 measurement ID', { exact: true });
  await expect(ga4).toBeVisible();

  // The shop's own ids, read from the api: the restore never depends on what the screen shows.
  const read = await page.request.get('/api/v1/settings');
  expect(read.ok()).toBe(true);
  const original = ((await read.json()) as { measurement: MeasurementSettings }).measurement;

  try {
    await ga4.fill(GA4_ID);
    await page.getByLabel('Mã xác minh Naver', { exact: true }).fill(NAVER_CODE);
    await save(page);
    await expect(page.getByText('Đã lưu mã đo lường.')).toBeVisible();

    await page.reload();
    await expect(ga4).toHaveValue(GA4_ID);
    await expect(page.getByLabel('Mã xác minh Naver', { exact: true })).toHaveValue(NAVER_CODE);

    await page.getByLabel('Google Ads ID', { exact: true }).fill(BAD_ADS_ID);
    await save(page);
    await expect(
      page.getByText('Mã Google Ads bắt đầu bằng AW- rồi tới 6–14 chữ số.'),
    ).toBeVisible();
    await expect(page.getByText('Đã lưu mã đo lường.')).toBeHidden();
  } finally {
    // Put the shop's own ids back, so the other specs and Lighthouse see the defaults. A failed
    // restore is logged, never thrown: it must not hide the assertion error that got us here.
    const failure = await page.request
      .put('/api/v1/settings/measurement', {
        data: original,
        headers: { [CSRF_HEADER]: CSRF_HEADER_VALUE },
      })
      .then((restored) => (restored.ok() ? null : `PUT answered ${restored.status()}`))
      .catch((error: unknown) => String(error));
    if (failure !== null) {
      console.error('Could not restore the measurement ids:', failure);
      test.info().annotations.push({ type: 'measurement-restore-failed', description: failure });
    }
  }
});
