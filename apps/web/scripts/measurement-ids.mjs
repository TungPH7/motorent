// Sets or clears the test measurement ids of the shop through the api, then waits until the site
// shows the change (A1 caches the shop's data for about 45 s, and the api adds 15 s).
// Usage: node scripts/measurement-ids.mjs set | clear
// Needs E2E_OWNER_PASSWORD; E2E_ADMIN_URL (api) and E2E_BASE_URL (A1) default to the local stack.
import { CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import { request } from '@playwright/test';

const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'http://127.0.0.1:8080';
const WEB_URL = (process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000').replace(/\/+$/, '');
const POLL_MS = 3_000;
const CACHE_WAIT_MS = 150_000;

/** Made-up ids: Google drops a hit for an id that does not exist, and the e2e never sends one. */
const TEST_IDS = {
  ga4Id: 'G-TEST1234',
  adsId: 'AW-123456789',
  adsChatLabel: 'chatLabel',
  adsCallLabel: 'callLabel',
  naverVerification: null,
};
const NO_IDS = {
  ga4Id: null,
  adsId: null,
  adsChatLabel: null,
  adsCallLabel: null,
  naverVerification: null,
};

const mode = process.argv[2];
if (mode !== 'set' && mode !== 'clear') {
  console.error('Usage: node scripts/measurement-ids.mjs set | clear');
  process.exit(2);
}
const password = process.env.E2E_OWNER_PASSWORD;
if (!password) {
  console.error('Set E2E_OWNER_PASSWORD.');
  process.exit(2);
}

// The same owner login as e2e/support/shop-api.ts (ownerApi): keep the two in step.
const api = await request.newContext({
  baseURL: ADMIN_URL,
  extraHTTPHeaders: { [CSRF_HEADER]: CSRF_HEADER_VALUE },
});
try {
  const login = await api.post('/api/v1/auth/login', {
    data: { username: process.env.E2E_OWNER_USERNAME ?? 'chu', password },
  });
  if (!login.ok()) throw new Error(`Owner sign-in failed: ${login.status()}`);
  const save = await api.put('/api/v1/settings/measurement', {
    data: mode === 'set' ? TEST_IDS : NO_IDS,
  });
  if (!save.ok()) throw new Error(`PUT settings/measurement failed: ${save.status()}`);
} finally {
  await api.dispose();
}

// The ids travel to the page in the server's HTML (props of the client component). A1 keeps the
// site data in one in-process cache shared by every page (src/lib/api/site-data.ts, FRESH_FOR_MS),
// so one page showing the change means every page will.
const deadline = Date.now() + CACHE_WAIT_MS;
for (;;) {
  const html = await (await fetch(`${WEB_URL}/en`)).text();
  const shown = html.includes(TEST_IDS.ga4Id);
  if (shown === (mode === 'set')) break;
  if (Date.now() > deadline) {
    console.error(`The site never ${mode === 'set' ? 'showed' : 'dropped'} the test ids.`);
    process.exit(1);
  }
  await new Promise((resolve) => setTimeout(resolve, POLL_MS));
}
console.log(`Measurement test ids: ${mode} done.`);
