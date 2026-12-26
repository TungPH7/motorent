/** The first of these means the guest is really there: work kept out of the first seconds may run. */
export const INTERACTION_EVENTS = [
  'pointerdown',
  'pointermove',
  'keydown',
  'scroll',
  'touchstart',
] as const;
export type InteractionEvent = (typeof INTERACTION_EVENTS)[number];

export interface RunWhenIdleOptions {
  /** After the page loaded, how long to wait before running at the next idle moment. */
  idleTimeoutMs: number;
  /** The interactions that run it at once; every one of INTERACTION_EVENTS when left out. */
  events?: readonly InteractionEvent[];
}

/**
 * Runs `run` once: on the first interaction, or `idleTimeoutMs` after the page loaded (at the next
 * idle moment, where the browser has requestIdleCallback), whichever comes first. Returns a
 * function that cancels a run that has not happened. Keeping work out of the first seconds keeps
 * it out of the TBT.
 */
export function runWhenIdle(
  win: Window,
  run: () => void,
  { idleTimeoutMs, events = INTERACTION_EVENTS }: RunWhenIdleOptions,
): () => void {
  let done = false;
  let idleHandle: number | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  function cancel() {
    done = true;
    for (const type of events) win.removeEventListener(type, start);
    win.removeEventListener('load', afterLoad);
    if (timer !== null) clearTimeout(timer);
    if (idleHandle !== null) win.cancelIdleCallback(idleHandle);
    timer = null;
    idleHandle = null;
  }

  function start() {
    if (done) return;
    cancel();
    run();
  }

  function afterIdleTime() {
    timer = null;
    if (typeof win.requestIdleCallback === 'function') idleHandle = win.requestIdleCallback(start);
    else start();
  }

  function afterLoad() {
    win.removeEventListener('load', afterLoad);
    timer = setTimeout(afterIdleTime, idleTimeoutMs);
  }

  for (const type of events) win.addEventListener(type, start, { passive: true });
  if (win.document.readyState === 'complete') afterLoad();
  else win.addEventListener('load', afterLoad);
  return cancel;
}
