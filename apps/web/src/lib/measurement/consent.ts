import { EEA_UK_CH_REGIONS } from '@motorent/contracts/consent-regions';

/** The `localStorage` key of the guest's cookie choice. */
export const CONSENT_STORAGE_KEY = 'consent';

/** Dispatched on `window` by the footer's "Cookie settings" link to show the banner again. */
export const CONSENT_REOPEN_EVENT = 'motorent:consent-reopen';

/** How long Google waits for a consent update before it measures with the defaults. */
const CONSENT_WAIT_FOR_UPDATE_MS = 500;

export type ConsentChoice = 'granted' | 'denied';

/** The four Consent Mode v2 kinds, each with one value. */
export interface ConsentState {
  ad_storage: ConsentChoice;
  ad_user_data: ConsentChoice;
  ad_personalization: ConsentChoice;
  analytics_storage: ConsentChoice;
}

/** A consent state, optionally limited to regions and held back while Google waits for an update. */
export interface ConsentSettings extends ConsentState {
  region?: readonly string[];
  wait_for_update?: number;
}

/** A `gtag('consent', …)` command, as the arguments of one call. */
export type GtagCommand = readonly ['consent', 'default' | 'update', ConsentSettings];

/** The shape of `window.gtag` for consent commands: the tag loader installs it, the banner only calls it. */
export type GtagFunction = (...command: GtagCommand) => void;

/** A window that may hold the tag loader's `gtag`. */
export type WindowWithGtag = Window & { gtag?: GtagFunction };

/** The page's `gtag`, if the tag loader has installed it. */
export function pageGtag(): GtagFunction | undefined {
  return (window as WindowWithGtag).gtag;
}

/** A choice older than this counts as no choice: the guest is asked again. */
export const CONSENT_MAX_AGE_DAYS = 180;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** `localStorage`, or null when the browser blocks it (the getter itself can throw). */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function stateOf(choice: ConsentChoice): ConsentState {
  return {
    ad_storage: choice,
    ad_user_data: choice,
    ad_personalization: choice,
    analytics_storage: choice,
  };
}

/**
 * The two defaults that run before any other tag command: denied for the EEA, UK and CH (Google
 * finds the region from the IP), granted everywhere else.
 */
export function defaultConsentCommands(): GtagCommand[] {
  return [
    [
      'consent',
      'default',
      {
        ...stateOf('denied'),
        region: [...EEA_UK_CH_REGIONS],
        wait_for_update: CONSENT_WAIT_FOR_UPDATE_MS,
      },
    ],
    ['consent', 'default', stateOf('granted')],
  ];
}

/** The command that records the guest's choice for all four kinds. */
export function updateConsentCommand(choice: ConsentChoice): GtagCommand {
  return ['consent', 'update', stateOf(choice)];
}

/** The stored choice; missing, broken, expired or unreadable data counts as no choice. */
export function readConsent(storage: Storage | null, now: Date): ConsentChoice | null {
  if (storage === null) return null;
  try {
    const raw = storage.getItem(CONSENT_STORAGE_KEY);
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    if (!('choice' in value) || !('date' in value) || typeof value.date !== 'string') return null;
    if (value.choice !== 'granted' && value.choice !== 'denied') return null;
    const age = now.getTime() - new Date(value.date).getTime();
    if (Number.isNaN(age) || age > CONSENT_MAX_AGE_DAYS * MS_PER_DAY) return null;
    return value.choice;
  } catch {
    return null;
  }
}

/** Stores the choice with its date; a blocked storage is ignored. */
export function writeConsent(storage: Storage | null, choice: ConsentChoice, now: Date): void {
  if (storage === null) return;
  try {
    storage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ choice, date: now.toISOString() }));
  } catch {
    // The choice still applies to this visit through the gtag update.
  }
}
