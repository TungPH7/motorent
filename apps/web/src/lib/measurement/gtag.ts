import type { ChatApp } from '@motorent/contracts/chat';
import type { PublicMeasurement } from '@motorent/contracts/public-site';
import type { ConsentCommand } from './consent';
import { measuredAddress } from './measured-address';

/** The values an event or config command carries; never personal data. */
export type GtagParams = Readonly<Record<string, string | number | boolean>>;

/** Every `gtag(...)` call the site makes, as the arguments of one call. */
export type GtagCommand =
  | ConsentCommand
  | readonly ['js', Date]
  | readonly ['set', string, boolean]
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

/** The page's `gtag`, if the stub is installed. */
export function pageGtag(): GtagFunction | undefined {
  return gtagHost(window).gtag;
}

/** The Ads side of the conversion events. */
export type ConversionConfig = Pick<
  PublicMeasurement,
  'ga4Id' | 'adsId' | 'adsChatLabel' | 'adsCallLabel'
>;

/** What a click on a contact button is counted for: a chat app, or the call button. */
export type ContactMethod = ChatApp | 'call';

/**
 * Counts a click on a chat or call button as a GA4 lead (when the GA4 id is set), and as an Ads
 * conversion when the shop set the Ads id and the label. Does nothing when measurement is off (`config` null) or no stub is
 * installed. An event takes the page's address by itself: one that names a bike by its plate gets a
 * cleaned address instead.
 */
export function trackContact(method: ContactMethod, config: ConversionConfig | null): void {
  const gtag = pageGtag();
  if (config === null || !gtag) return;
  const address = measuredAddress(window.location.href);
  const page = address === window.location.href ? {} : { page_location: address };
  if (config.ga4Id) {
    gtag('event', 'generate_lead', {
      method: method.toLowerCase(),
      send_to: config.ga4Id,
      ...page,
    });
  }
  const label = method === 'call' ? config.adsCallLabel : config.adsChatLabel;
  if (config.adsId && label) {
    gtag('event', 'conversion', { send_to: `${config.adsId}/${label}`, ...page });
  }
}

/** The ad click ids Google Ads adds to a landing URL (web, iOS app-to-web, iOS web-to-app). */
const AD_CLICK_PARAMS = ['gclid', 'gbraid', 'wbraid'] as const;

/** Whether a landing URL comes from an ad click: its conversions need gtag.js without delay. */
export function hasAdClickId(href: string): boolean {
  const { searchParams } = new URL(href);
  return AD_CLICK_PARAMS.some((name) => searchParams.has(name));
}
