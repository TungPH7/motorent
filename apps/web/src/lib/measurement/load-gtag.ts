import { runWhenIdle, type InteractionEvent } from '~/lib/browser/run-when-idle';

/** gtag.js's address; the id of the GA4 property or the Ads account goes in `id`. */
const GTAG_SCRIPT_URL = 'https://www.googletagmanager.com/gtag/js';

/**
 * The first of these means the guest is really there: gtag.js is worth its cost then. A mouse that
 * only moves over the page does not count.
 */
const GTAG_INTERACTION_EVENTS: readonly InteractionEvent[] = [
  'pointerdown',
  'keydown',
  'scroll',
  'touchstart',
];

export interface LoadGtagOptions {
  /** After the page loaded, how long to wait before loading gtag.js at the next idle moment. */
  idleTimeoutMs: number;
  /** Load now, without waiting (an ad landing: its conversion needs the click id read at once). */
  immediate?: boolean;
}

/**
 * Inserts the async gtag.js script once: on the first interaction, or `idleTimeoutMs` after the
 * page loaded (at the next idle moment), whichever comes first; at once when `immediate`. Does
 * nothing when gtag.js is already on the page. Returns a function that cancels a load that has not
 * started. Keeping gtag.js out of the first seconds keeps it out of the TBT.
 */
export function loadGtagWhenIdle(win: Window, id: string, options: LoadGtagOptions): () => void {
  const insert = () => {
    const present = win.document.querySelector(`script[src^="${GTAG_SCRIPT_URL}"]`);
    if (present) return;
    const script = win.document.createElement('script');
    script.async = true;
    script.src = `${GTAG_SCRIPT_URL}?id=${encodeURIComponent(id)}`;
    win.document.head.appendChild(script);
  };

  if (options.immediate) {
    insert();
    return () => undefined;
  }
  return runWhenIdle(win, insert, {
    idleTimeoutMs: options.idleTimeoutMs,
    events: GTAG_INTERACTION_EVENTS,
  });
}
