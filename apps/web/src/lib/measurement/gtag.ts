import type { ChatApp } from '@motorent/contracts/chat';
import type { PublicMeasurement } from '@motorent/contracts/public-site';
import type { ConsentCommand } from './consent';

/** The values an event or config command carries; never personal data. */
export type GtagParams = Readonly<Record<string, string | number | boolean>>;

/** Every `gtag(...)` call the site makes, as the arguments of one call. */
export type GtagCommand =
  | ConsentCommand
  | readonly ['js', Date]
  | readonly ['config', string]
  | readonly ['config', string, GtagParams]
  | readonly ['event', string]
  | readonly ['event', string, GtagParams];

export type GtagFunction = (...command: GtagCommand) => void;

/** What gtag.js reads: the `arguments` objects the stub pushed. */
export type DataLayer = IArguments[];

/** A window that may hold the tag's `dataLayer` and `gtag`. */
export type GtagHost = Window & { dataLayer?: DataLayer; gtag?: GtagFunction };

/** The window seen as a tag host; the one place that widens `Window`. */
export function gtagHost(win: Window): GtagHost {
  return win;
}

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

/** The page's `gtag`, if the stub is installed. */
export function pageGtag(): GtagFunction | undefined {
  return gtagHost(window).gtag;
}

/** The Ads side of the conversion events. */
export type ConversionConfig = Pick<PublicMeasurement, 'adsId' | 'adsChatLabel' | 'adsCallLabel'>;

/** What a click on a contact button is counted for: a chat app, or the call button. */
export type ContactMethod = ChatApp | 'call';

/**
 * Counts a click on a chat or call button as a lead, and as an Ads conversion when the shop set
 * the Ads id and the label. Does nothing when measurement is off (`config` null) or no stub is
 * installed.
 */
export function trackContact(method: ContactMethod, config: ConversionConfig | null): void {
  const gtag = pageGtag();
  if (config === null || !gtag) return;
  gtag('event', 'generate_lead', { method: method.toLowerCase() });
  const label = method === 'call' ? config.adsCallLabel : config.adsChatLabel;
  if (config.adsId && label) gtag('event', 'conversion', { send_to: `${config.adsId}/${label}` });
}
