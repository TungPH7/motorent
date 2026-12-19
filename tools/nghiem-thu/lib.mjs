// Helpers for capturing the acceptance guide's screenshots from the local guide stack.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { OUT, PHOTOS, RAW, SECRETS } from './paths.mjs';

export { chromium, expect, OUT, PHOTOS };

/** The throwaway stack's sites, as infra/compose.local.yaml publishes them. */
export const A2 = 'http://127.0.0.1:8080';
export const A1 = 'http://127.0.0.1:3000';
mkdirSync(RAW, { recursive: true });
const secret = (name) => readFileSync(path.join(SECRETS, name), 'utf8').trim();
export const OWNER_PASSWORD = secret('owner-password');
export const STAFF_PASSWORD = secret('staff-password');

export const DESKTOP = { width: 1280, height: 800 };
export const PHONE = { width: 390, height: 844 };

const TZ = 'Asia/Ho_Chi_Minh';
const DAY_MS = 86_400_000;
export const HOUR_MS = 3_600_000;
export const MINUTE_MS = 60_000;

/** The shop's calendar day `days` from today, YYYY-MM-DD. */
export function shopDay(days) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(
    new Date(Date.now() + days * DAY_MS),
  );
}
/** A time as the shop's time fields take it: YYYY-MM-DDTHH:mm in Da Nang. */
export function shopInput(at) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at);
  const p = (t) => parts.find((x) => x.type === t)?.value ?? '';
  return `${p('year')}-${p('month')}-${p('day')}T${p('hour')}:${p('minute')}`;
}

export async function newContext(browser, viewport, extra = {}) {
  const phone = viewport.width < 600;
  return browser.newContext({
    viewport,
    deviceScaleFactor: phone ? 2 : 1,
    isMobile: phone,
    hasTouch: phone,
    locale: 'vi-VN',
    timezoneId: TZ,
    acceptDownloads: true,
    ...extra,
  });
}

const HIGHLIGHT_STYLE =
  'outline: 3px solid #0a84ff !important; outline-offset: 3px !important; border-radius: 6px;';

/** Screenshot of the viewport (or of `options.locator`), with the given locators outlined in blue. */
export async function shot(page, name, options = {}) {
  const {
    highlight = [],
    fullPage = false,
    locator = null,
    scrollTo = null,
    top = false,
  } = options;
  // No focus ring of the last field typed in.
  await page.evaluate(
    () => document.activeElement instanceof HTMLElement && document.activeElement.blur(),
  );
  // A full-page shot keeps fixed bars where the scroll left them: start from the top.
  if (fullPage) await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  if (scrollTo) {
    await scrollTo.evaluate((el, atTop) => {
      el.scrollIntoView({ block: atTop ? 'start' : 'center', behavior: 'instant' });
      if (atTop) window.scrollBy(0, -110); // clear the sticky header
    }, top);
  }
  const handles = [];
  for (const target of highlight) {
    const handle = await target.elementHandle();
    if (handle) {
      await handle.evaluate((el, style) => {
        // Table rows draw no outline: tint their cells instead.
        const targets = el.tagName === 'TR' ? [...el.children] : [el];
        for (const item of targets) {
          item.dataset.guideOldStyle = item.getAttribute('style') ?? '';
          const extra = el.tagName === 'TR' ? 'background: #0a84ff26 !important;' : style;
          item.setAttribute('style', `${item.dataset.guideOldStyle};${extra}`);
        }
      }, HIGHLIGHT_STYLE);
      handles.push(handle);
    }
  }
  // Let fonts, transitions and toasts settle.
  await page.waitForTimeout(400);
  const file = path.join(RAW, `${name}.png`);
  if (locator) await locator.screenshot({ path: file });
  else await page.screenshot({ path: file, fullPage });
  for (const handle of handles) {
    await handle.evaluate((el) => {
      const targets = el.tagName === 'TR' ? [...el.children] : [el];
      for (const item of targets) {
        item.setAttribute('style', item.dataset.guideOldStyle ?? '');
        delete item.dataset.guideOldStyle;
      }
    });
  }
  console.log(`shot ${name}`);
}

export async function signIn(page, username, password) {
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

export async function signInOwner(page, nextPath = '/') {
  await page.goto(`${A2}${nextPath}`);
  await signIn(page, 'chu', OWNER_PASSWORD);
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

export async function signInStaff(page, nextPath = '/') {
  await page.goto(`${A2}${nextPath}`);
  await signIn(page, 'lan', STAFF_PASSWORD);
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

export const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Runs one capture part with a fresh browser; closes it whatever happens. */
export async function run(part) {
  const browser = await chromium.launch();
  try {
    await part(browser);
  } finally {
    await browser.close();
  }
}
