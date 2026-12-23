import { test as base, expect } from '@playwright/test';
import { blockOutsideTraffic, type OutsideTraffic } from './outside-traffic';

declare global {
  interface Window {
    reportCspViolation?: (violation: string) => Promise<void>;
  }
}

/**
 * `test` that also fails on any Content-Security-Policy violation (as A2's e2e): the site must run
 * cleanly under the CSP its proxy sends.
 */
export const test = base.extend<{ cspViolations: string[]; outside: OutsideTraffic }>({
  /** Every page stays off the real OpenStreetMap and YouTube; `tileRequests` lists the tiles asked for. */
  outside: [
    async ({ page }, use) => {
      await use(await blockOutsideTraffic(page));
    },
    { auto: true },
  ],
  cspViolations: [
    async ({ page }, use) => {
      const violations: string[] = [];
      await page.exposeFunction('reportCspViolation', (violation: string) => {
        violations.push(violation);
      });
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
          void window.reportCspViolation?.(`${event.violatedDirective} ${event.blockedURI}`);
        });
      });
      await use(violations);
      expect(violations, 'CSP violations').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
