import { z } from 'zod';
import { modelAvailabilitySchema } from './availability.js';
import { bikeColorSchema } from './bike-colors.js';
import { chatAppSchema, secondAppsSchema } from './chat.js';
import { timestampSchema } from './dates.js';
import { geoPointSchema } from './geo.js';
import { islandLandmarkSchema, licenseClassSchema, vehicleTypeSchema } from './fleet.js';
import type { SiteLocale } from './locales.js';
import {
  adsIdSchema,
  adsLabelSchema,
  ga4IdSchema,
  naverVerificationSchema,
} from './measurement.js';
import { vndSchema } from './money.js';
import { deliveryRuleSchema, googleRatingSchema, openingHoursSchema } from './settings.js';
import { slugSchema } from './slug.js';
import { THEME_KEYS } from './themes.js';

/** Currencies a price is shown in, next to VND, as an estimate (spec §6.6.5). */
export const RATE_CURRENCIES = ['USD', 'EUR', 'KRW', 'JPY', 'CNY'] as const;
export type RateCurrency = (typeof RATE_CURRENCIES)[number];

/** Each language's estimate currency; Vietnamese shows VND alone. */
export const ESTIMATE_CURRENCY: Record<SiteLocale, RateCurrency | null> = {
  en: 'USD',
  fr: 'EUR',
  ko: 'KRW',
  ja: 'JPY',
  zh: 'CNY',
  vi: null,
};

export const ratesSchema = z.object({
  base: z.literal('VND'),
  /** How much of each currency one dong buys. */
  perVnd: z.record(z.enum(RATE_CURRENCIES), z.number().positive()),
  fetchedAt: timestampSchema,
});
export type Rates = z.infer<typeof ratesSchema>;

/** An app the owner switched on, and how to reach the shop there. */
export const publicChatChannelSchema = z.object({ app: chatAppSchema, handle: z.string() });
export type PublicChatChannel = z.infer<typeof publicChatChannelSchema>;

/** What the site needs to measure: the two ids and the two conversion labels. */
export const publicMeasurementSchema = z.strictObject({
  ga4Id: ga4IdSchema,
  adsId: adsIdSchema,
  adsChatLabel: adsLabelSchema,
  adsCallLabel: adsLabelSchema,
});
export type PublicMeasurement = z.infer<typeof publicMeasurementSchema>;

/** A picture the site shows at its public address; the size is null when it is not known. */
export const publicImageSchema = z.object({
  url: z.url(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
});
export type PublicImage = z.infer<typeof publicImageSchema>;

/** Everything the site shows of the shop; nothing about guests, staff or money taken. */
export const publicSiteSchema = z.object({
  shopName: z.string(),
  shortName: z.string(),
  phone: z.string(),
  address: z.string(),
  email: z.string(),
  openingHours: openingHoursSchema.nullable(),
  /** null until the owner sets it: the site shows no map then. */
  mapPoint: geoPointSchema.nullable(),
  delivery: deliveryRuleSchema,
  chatChannels: z.array(publicChatChannelSchema),
  /** The app that goes beside WhatsApp, per page language. */
  secondApps: secondAppsSchema,
  /** The shop's Google score, typed by the owner; null until set. */
  googleRating: googleRatingSchema.nullable(),
  /** The shop's Google review page; empty until set. */
  googleReviewUrl: z.string(),
  wechatQrUrl: z.url().nullable(),
  /** The home page's hero pictures, for wide and for tall screens; null until uploaded. */
  homeHero: z.object({ wide: publicImageSchema.nullable(), tall: publicImageSchema.nullable() }),
  /** null until the first rates arrive. */
  rates: ratesSchema.nullable(),
  /** The holiday theme running today in the shop's time zone; null when none. */
  activeTheme: z.enum(THEME_KEYS).nullable(),
  /** The ids the site measures with; null when neither the GA4 id nor the Ads id is set. */
  measurement: publicMeasurementSchema.nullable(),
  /** The Naver site verification code; null until set. */
  naverVerification: naverVerificationSchema.nullable(),
});
export type PublicSite = z.infer<typeof publicSiteSchema>;

const specSchema = z.int().nullable();

/**
 * One bike of a model. The site shows the full plate (the shop owner's decision of 29/12); no
 * internal id, mileage, purchase date or notes.
 */
export const publicBikeUnitSchema = z.object({
  plate: z.string(),
  color: bikeColorSchema,
  modelYear: z.int().nullable(),
  availability: modelAvailabilitySchema,
});
export type PublicBikeUnit = z.infer<typeof publicBikeUnitSchema>;

/** A model as the site lists it: specs, prices, photos, today's status and each bike; no ids. */
export const publicBikeModelSchema = z.object({
  slug: slugSchema,
  name: z.string(),
  type: vehicleTypeSchema,
  licenseClass: licenseClassSchema,
  engineCc: specSchema,
  motorWatts: specSchema,
  topSpeedKmh: specSchema,
  storageLiters: specSchema,
  seatHeightMm: specSchema,
  weightKg: specSchema,
  rangeKm: specSchema,
  dayVnd: vndSchema,
  weekVnd: vndSchema,
  monthVnd: vndSchema,
  hourVnd: vndSchema,
  depositVnd: vndSchema,
  photos: z.array(
    z.object({
      url: z.url(),
      /** The photo's depth map, which lets the site move it; null when it has none. */
      depthUrl: z.url().nullable(),
      width: z.int().nullable(),
      height: z.int().nullable(),
      /** The colour the photo shows; null when it serves every colour. */
      color: bikeColorSchema.nullable().default(null),
    }),
  ),
  /** The model's island picture on the home page; null until uploaded. */
  island: publicImageSchema.nullable(),
  islandLandmark: islandLandmarkSchema.nullable(),
  availability: modelAvailabilitySchema,
  /** The bikes in use: free today first, then by the day each is back, then in maintenance. */
  units: z.array(publicBikeUnitSchema).default([]),
});
export type PublicBikeModel = z.infer<typeof publicBikeModelSchema>;

export const publicBikeModelListSchema = z.object({ data: z.array(publicBikeModelSchema) });
export type PublicBikeModelList = z.infer<typeof publicBikeModelListSchema>;
