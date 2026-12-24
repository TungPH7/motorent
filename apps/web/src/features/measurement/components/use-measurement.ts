'use client';

import { useEffect } from 'react';
import type { PublicMeasurement } from '@motorent/contracts/public-site';
import {
  browserStorage,
  defaultConsentCommands,
  readConsent,
  updateConsentCommand,
} from '~/lib/measurement/consent';
import { ensureGtagStub, gtagHost } from '~/lib/measurement/gtag';
import { loadGtagWhenIdle } from '~/lib/measurement/load-gtag';

/** How long after the page loaded gtag.js may wait for an idle moment (see global constraints). */
const GTAG_IDLE_TIMEOUT_MS = 4000;

/**
 * Sets the tag up once on mount, in the order Consent Mode needs: the stub, the two consent
 * defaults, the stored choice if there is one, `js`, `config` per id, then the idle load of
 * gtag.js.
 */
export function useMeasurement({ ga4Id, adsId }: PublicMeasurement): void {
  useEffect(() => {
    const loadId = ga4Id ?? adsId;
    if (loadId === null) return;
    ensureGtagStub(window);
    const gtag = gtagHost(window).gtag;
    if (!gtag) return;
    for (const command of defaultConsentCommands()) gtag(...command);
    const stored = readConsent(browserStorage(), new Date());
    if (stored !== null) gtag(...updateConsentCommand(stored));
    gtag('js', new Date());
    if (ga4Id !== null) gtag('config', ga4Id, { send_page_view: true });
    if (adsId !== null) gtag('config', adsId);
    const cancel = loadGtagWhenIdle(window, loadId, { idleTimeoutMs: GTAG_IDLE_TIMEOUT_MS });
    return cancel;
  }, [ga4Id, adsId]);
}
