import { EEA_UK_CH_REGIONS } from '@motorent/contracts/measurement';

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

/** The shape of `window.gtag`: the tag loader (Task 4) installs it, the banner only calls it. */
export type GtagFunction = (...command: GtagCommand) => void;

declare global {
  interface Window {
    gtag?: GtagFunction;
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

/** The stored choice; missing, broken or unreadable data counts as no choice. */
export function readConsent(storage: Storage): ConsentChoice | null {
  try {
    const raw = storage.getItem(CONSENT_STORAGE_KEY);
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null || !('choice' in value)) return null;
    return value.choice === 'granted' || value.choice === 'denied' ? value.choice : null;
  } catch {
    return null;
  }
}

/** Stores the choice with its date; a blocked storage is ignored. */
export function writeConsent(storage: Storage, choice: ConsentChoice, now: Date): void {
  try {
    storage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ choice, date: now.toISOString() }));
  } catch {
    // The choice still applies to this visit through the gtag update.
  }
}
