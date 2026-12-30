import type { Page } from '@playwright/test';

/** The JSON-LD of the page, one entry for each script. */
export const structuredData = (page: Page): Promise<unknown[]> =>
  page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) =>
      scripts.map((script) => JSON.parse(script.textContent ?? '') as unknown),
    );
