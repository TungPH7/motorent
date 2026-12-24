/** gtag.js's address; the id of the GA4 property or the Ads account goes in `id`. */
const GTAG_SCRIPT_URL = 'https://www.googletagmanager.com/gtag/js';

/** The first of these means the guest is really there: gtag.js is worth its cost then. */
const INTERACTION_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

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
  let started = false;
  let idleHandle: number | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cancel = () => {
    for (const type of INTERACTION_EVENTS) win.removeEventListener(type, start);
    win.removeEventListener('load', afterLoad);
    if (timer !== null) clearTimeout(timer);
    if (idleHandle !== null) win.cancelIdleCallback(idleHandle);
    timer = null;
    idleHandle = null;
  };

  function start() {
    if (started) return;
    started = true;
    cancel();
    const present = win.document.querySelector(`script[src^="${GTAG_SCRIPT_URL}"]`);
    if (present) return;
    const script = win.document.createElement('script');
    script.async = true;
    script.src = `${GTAG_SCRIPT_URL}?id=${encodeURIComponent(id)}`;
    win.document.head.appendChild(script);
  }

  function afterIdleTime() {
    timer = null;
    if (typeof win.requestIdleCallback === 'function') idleHandle = win.requestIdleCallback(start);
    else start();
  }

  function afterLoad() {
    win.removeEventListener('load', afterLoad);
    timer = setTimeout(afterIdleTime, options.idleTimeoutMs);
  }

  if (options.immediate) {
    start();
    return cancel;
  }
  for (const type of INTERACTION_EVENTS) win.addEventListener(type, start, { passive: true });
  if (win.document.readyState === 'complete') afterLoad();
  else win.addEventListener('load', afterLoad);
  return cancel;
}
