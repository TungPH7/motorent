import { gtagHost, type DataLayer } from './gtag';

/**
 * Installs Google's stub: `gtag` pushes its `arguments` object into `dataLayer` (gtag.js ignores
 * plain arrays for some commands). Commands made before gtag.js loads wait there, none are lost.
 */
export function ensureGtagStub(win: Window): void {
  const host = gtagHost(win);
  const dataLayer: DataLayer = host.dataLayer ?? [];
  host.dataLayer = dataLayer;
  if (host.gtag) return;
  host.gtag = function gtag() {
    // Google's documented stub pushes `arguments`, not a rest array.
    dataLayer.push(arguments);
  };
}
