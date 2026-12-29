'use client';

import type { PublicMeasurement } from '@motorent/contracts/public-site';
import { useEffect } from 'react';
import {
  browserStorage,
  defaultConsentCommands,
  readConsent,
  updateConsentCommand,
} from '~/lib/measurement/consent';
import { gtagHost, hasAdClickId, type DataLayer } from '~/lib/measurement/gtag';
import { ensureGtagStub } from '~/lib/measurement/gtag-stub';
import { loadGtagWhenIdle } from '~/lib/measurement/load-gtag';
import { measuredAddress } from '~/lib/measurement/measured-address';

/** How long after the page loaded gtag.js may wait before loading at an idle moment. */
const GTAG_IDLE_TIMEOUT_MS = 4000;

/** The data layers the setup has already filled: a remount must not queue its commands again. */
const configured = new WeakSet<DataLayer>();

/**
 * Sets the tag up on mount, in the order Consent Mode needs: the stub, the two consent defaults,
 * the stored choice if there is one, ad click redaction, `js`, `config` per id (and the first page
 * view), then the load of gtag.js. The commands are queued once per page, with the landing URL as
 * `page_location` of the first page view and of the Ads tag: gtag.js reads the address
 * only when it runs, by when the guest may have moved on and the utm and ad click parameters
 * would be gone. An ad landing loads gtag.js at once for the same reason. The bike a model's page is
 * opened at (its plate) is left out of the address.
 */
export function useMeasurement({ ga4Id, adsId }: PublicMeasurement): void {
  useEffect(() => {
    const loadId = ga4Id ?? adsId;
    if (loadId === null) return;
    ensureGtagStub(window);
    const { gtag, dataLayer } = gtagHost(window);
    if (!gtag || !dataLayer) return;
    const landing = measuredAddress(window.location.href);
    if (!configured.has(dataLayer)) {
      configured.add(dataLayer);
      for (const command of defaultConsentCommands()) gtag(...command);
      const stored = readConsent(browserStorage(), new Date());
      if (stored !== null) gtag(...updateConsentCommand(stored));
      // While ad_storage is denied, gtag.js strips ad click ids from its requests.
      gtag('set', 'ads_data_redaction', true);
      gtag('js', new Date());
      if (ga4Id !== null) {
        // `config` parameters persist for every later event of the tag, so the landing URL goes
        // on one explicit page_view and not on the config.
        gtag('config', ga4Id, { send_page_view: false });
        gtag('event', 'page_view', { send_to: ga4Id, page_location: landing });
      }
      if (adsId !== null) gtag('config', adsId, { page_location: landing });
    }
    return loadGtagWhenIdle(window, loadId, {
      idleTimeoutMs: GTAG_IDLE_TIMEOUT_MS,
      immediate: hasAdClickId(landing),
    });
  }, [ga4Id, adsId]);
}
