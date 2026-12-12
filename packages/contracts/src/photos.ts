import { z } from 'zod';
import { timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';

/** What a photo shows. The first seven are required before a contract is complete (§6.3.3). */
export const PHOTO_KINDS = [
  'CONTRACT_PAGE',
  'IDENTITY_DOCUMENT',
  'VEHICLE_FRONT',
  'VEHICLE_REAR',
  'VEHICLE_LEFT',
  'VEHICLE_RIGHT',
  'ODOMETER',
  'DRIVER_LICENSE',
  'BIKE_MODEL',
] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number];
export const photoKindSchema = z.enum(PHOTO_KINDS);

/** The record a photo belongs to. */
export const PHOTO_OWNER_TYPES = ['CONTRACT', 'DRIVER', 'BIKE_MODEL'] as const;
export type PhotoOwnerType = (typeof PHOTO_OWNER_TYPES)[number];
export const photoOwnerTypeSchema = z.enum(PHOTO_OWNER_TYPES);

/** The photos a contract needs: its pages, the ID document, four sides of the bike, the odometer. */
export const REQUIRED_CONTRACT_PHOTO_KINDS = [
  'CONTRACT_PAGE',
  'IDENTITY_DOCUMENT',
  'VEHICLE_FRONT',
  'VEHICLE_REAR',
  'VEHICLE_LEFT',
  'VEHICLE_RIGHT',
  'ODOMETER',
] as const satisfies readonly PhotoKind[];

/** A licence is kept with its rider for later rentals; a model photo with its model. */
export function photoOwnerTypeOf(kind: PhotoKind): PhotoOwnerType {
  if (kind === 'DRIVER_LICENSE') return 'DRIVER';
  if (kind === 'BIKE_MODEL') return 'BIKE_MODEL';
  return 'CONTRACT';
}

/** The required kinds not among `present`, in checklist order. */
export function missingPhotoKinds(present: readonly PhotoKind[]): PhotoKind[] {
  return REQUIRED_CONTRACT_PHOTO_KINDS.filter((kind) => !present.includes(kind));
}

/** A photo compressed on the phone is far below this; anything larger is not one. */
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
/** The long edge a photo is scaled down to on the phone (§6.8). */
export const PHOTO_LONG_EDGE_PX = 1600;
/** How long a signed link to a private photo works (§6.8: "a few minutes"). */
export const PHOTO_VIEW_SECONDS = 300;

/** The text fields sent with a photo upload (multipart). */
export const photoUploadFieldsSchema = z.strictObject({
  /** Made on the phone; sending the same photo again returns the one already saved. */
  clientId: z.uuid(),
  kind: photoKindSchema,
  ownerId: entityIdSchema,
  /** From the photo's EXIF, when it has one; a form field arrives as '' when empty. */
  takenAt: z.preprocess((value) => (value === '' ? null : value), timestampSchema.nullable()),
});
export type PhotoUploadFields = z.infer<typeof photoUploadFieldsSchema>;

export const photoSchema = z.object({
  id: entityIdSchema,
  clientId: z.uuid(),
  kind: photoKindSchema,
  ownerType: photoOwnerTypeSchema,
  ownerId: entityIdSchema,
  takenAt: timestampSchema.nullable(),
  receivedAt: timestampSchema,
  uploadedBy: z.object({ id: entityIdSchema, displayName: z.string() }),
  /** Only model photos can be hidden; evidence photos are never changed or removed. */
  hidden: z.boolean(),
});
export type Photo = z.infer<typeof photoSchema>;

export const photoListQuerySchema = z.object({
  ownerType: photoOwnerTypeSchema,
  ownerId: entityIdSchema,
});
export type PhotoListQuery = z.infer<typeof photoListQuerySchema>;

export const photoListResponseSchema = z.object({ data: z.array(photoSchema) });
export type PhotoListResponse = z.infer<typeof photoListResponseSchema>;

/** Where to load a photo: a short-lived signed link, or the public address of a model photo. */
export const photoViewSchema = z.object({ url: z.url(), expiresAt: timestampSchema.nullable() });
export type PhotoView = z.infer<typeof photoViewSchema>;
