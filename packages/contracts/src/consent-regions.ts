// No imports on purpose: the cookie banner in A1 loads this module without zod.

/** The regions Google's Consent Mode treats as denied by default: 27 EU states, IS, LI, NO, GB, CH. */
export const EEA_UK_CH_REGIONS = [
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
  'IS',
  'LI',
  'NO',
  'GB',
  'CH',
] as const;

/** Device time zones starting with this ask for consent. */
export const CONSENT_BANNER_TIME_ZONE_PREFIX = 'Europe/';

/** European time zones that do not start with `Europe/`. */
export const CONSENT_BANNER_TIME_ZONES: readonly string[] = [
  'Atlantic/Reykjavik',
  'Atlantic/Canary',
  'Atlantic/Madeira',
  'Atlantic/Azores',
  'Arctic/Longyearbyen',
  // Cyprus.
  'Asia/Nicosia',
  'Asia/Famagusta',
  // Outermost regions of the EU, and Ceuta.
  'Indian/Reunion',
  'Indian/Mayotte',
  'America/Guadeloupe',
  'America/Martinique',
  'America/Cayenne',
  'America/Marigot',
  'Africa/Ceuta',
];

/** Whether a device in this time zone is shown the consent banner. */
export function needsConsentBanner(timeZone: string): boolean {
  return (
    timeZone.startsWith(CONSENT_BANNER_TIME_ZONE_PREFIX) ||
    CONSENT_BANNER_TIME_ZONES.includes(timeZone)
  );
}
