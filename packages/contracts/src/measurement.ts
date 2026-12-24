import { z } from 'zod';

/** GA4 measurement id: `G-` and 4 to 16 capital letters or digits. */
const GA4_ID_PATTERN = /^G-[A-Z0-9]{4,16}$/;
/** Google Ads id: `AW-` and 6 to 14 digits. */
const ADS_ID_PATTERN = /^AW-\d{6,14}$/;
/** An Ads conversion label: 4 to 40 letters, digits, `_` or `-`. */
const ADS_LABEL_PATTERN = /^[A-Za-z0-9_-]{4,40}$/;
/** The Naver site verification code: 10 to 80 letters, digits, `_` or `-`. */
const NAVER_VERIFICATION_PATTERN = /^[A-Za-z0-9_-]{10,80}$/;

/** A trimmed code that must match `pattern`; empty or missing means switched off (null). */
function optionalCode(pattern: RegExp, key: string) {
  return z.preprocess(
    (value) => {
      if (typeof value !== 'string') return value;
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed;
    },
    z
      .string()
      .refine((value) => pattern.test(value), { params: { key } })
      .nullable(),
  );
}

export const ga4IdSchema = optionalCode(GA4_ID_PATTERN, 'ga4IdFormat');
export const adsIdSchema = optionalCode(ADS_ID_PATTERN, 'adsIdFormat');
export const adsLabelSchema = optionalCode(ADS_LABEL_PATTERN, 'adsLabelFormat');
export const naverVerificationSchema = optionalCode(
  NAVER_VERIFICATION_PATTERN,
  'naverVerificationFormat',
);

/** The measurement ids the owner keeps in A2; every one is null (switched off) until set. */
export const measurementSettingsSchema = z.strictObject({
  ga4Id: ga4IdSchema,
  adsId: adsIdSchema,
  /** The Ads conversion label of a chat button click. */
  adsChatLabel: adsLabelSchema,
  /** The Ads conversion label of a call button click. */
  adsCallLabel: adsLabelSchema,
  naverVerification: naverVerificationSchema,
});
export type MeasurementSettings = z.output<typeof measurementSettingsSchema>;
export type MeasurementSettingsInput = z.input<typeof measurementSettingsSchema>;

export const DEFAULT_MEASUREMENT_SETTINGS: MeasurementSettings = {
  ga4Id: null,
  adsId: null,
  adsChatLabel: null,
  adsCallLabel: null,
  naverVerification: null,
};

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
];

/** Whether a device in this time zone is shown the consent banner. */
export function needsConsentBanner(timeZone: string): boolean {
  return (
    timeZone.startsWith(CONSENT_BANNER_TIME_ZONE_PREFIX) ||
    CONSENT_BANNER_TIME_ZONES.includes(timeZone)
  );
}
