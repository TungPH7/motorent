import { z } from 'zod';
import { bikeColorSchema } from './bike-colors.js';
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
  'DAMAGE',
  'MESSAGE',
  'WECHAT_QR',
  'ARTICLE_IMAGE',
  'HOME_HERO_WIDE',
  'HOME_HERO_TALL',
  'BIKE_ISLAND',
] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number];
export const photoKindSchema = z.enum(PHOTO_KINDS);

/**
 * The occasion a photo is taken at, and so the record it belongs to: the handover and the return
 * (a contract), each side of a bike swap and an extension (an addendum), a rider, a model.
 */
export const PHOTO_OWNER_TYPES = [
  'CONTRACT',
  'RETURN',
  'SWAP_OLD',
  'SWAP_NEW',
  'EXTENSION',
  'DRIVER',
  'BIKE_MODEL',
  'SHOP',
  'ARTICLE',
] as const;
export type PhotoOwnerType = (typeof PHOTO_OWNER_TYPES)[number];
export const photoOwnerTypeSchema = z.enum(PHOTO_OWNER_TYPES);

/** The shop's own photos (its WeChat QR code, the home hero) are filed under this one owner id. */
export const SHOP_PHOTO_OWNER_ID = 'shop';

/** The photos a handover needs: its pages, the ID document, four sides of the bike, the odometer. */
const HANDOVER_PHOTO_KINDS = [
  'CONTRACT_PAGE',
  'IDENTITY_DOCUMENT',
  'VEHICLE_FRONT',
  'VEHICLE_REAR',
  'VEHICLE_LEFT',
  'VEHICLE_RIGHT',
  'ODOMETER',
] as const satisfies readonly PhotoKind[];

const BIKE_SIDES = [
  'VEHICLE_FRONT',
  'VEHICLE_REAR',
  'VEHICLE_LEFT',
  'VEHICLE_RIGHT',
  'ODOMETER',
] as const satisfies readonly PhotoKind[];

/** The photos each occasion takes, required ones first. */
export const PHOTO_KINDS_BY_OWNER: Record<PhotoOwnerType, readonly PhotoKind[]> = {
  CONTRACT: HANDOVER_PHOTO_KINDS,
  RETURN: [...BIKE_SIDES, 'DAMAGE'],
  SWAP_OLD: [...BIKE_SIDES, 'DAMAGE'],
  SWAP_NEW: BIKE_SIDES,
  EXTENSION: ['MESSAGE'],
  DRIVER: ['DRIVER_LICENSE'],
  BIKE_MODEL: ['BIKE_MODEL', 'BIKE_ISLAND'],
  SHOP: ['WECHAT_QR', 'HOME_HERO_WIDE', 'HOME_HERO_TALL'],
  ARTICLE: ['ARTICLE_IMAGE'],
};

/** Kinds with one live photo per owner: a new upload hides the older ones. */
export const SINGLE_PHOTO_KINDS = [
  'WECHAT_QR',
  'HOME_HERO_WIDE',
  'HOME_HERO_TALL',
  'BIKE_ISLAND',
] as const satisfies readonly PhotoKind[];

/** The photos an occasion is not complete without (§6.3.3; returns and swaps like a handover). */
export const REQUIRED_PHOTO_KINDS: Record<PhotoOwnerType, readonly PhotoKind[]> = {
  CONTRACT: HANDOVER_PHOTO_KINDS,
  RETURN: BIKE_SIDES,
  SWAP_OLD: BIKE_SIDES,
  SWAP_NEW: BIKE_SIDES,
  EXTENSION: [],
  DRIVER: [],
  BIKE_MODEL: [],
  SHOP: [],
  ARTICLE: [],
};

/** The required kinds of an occasion not among `present`, in checklist order. */
export function missingPhotoKinds(
  ownerType: PhotoOwnerType,
  present: readonly PhotoKind[],
): PhotoKind[] {
  return REQUIRED_PHOTO_KINDS[ownerType].filter((kind) => !present.includes(kind));
}

/** A photo compressed on the phone is far below this; anything larger is not one. */
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
/** The long edge a photo is scaled down to on the phone (§6.8). */
export const PHOTO_LONG_EDGE_PX = 1600;
/** A depth map (PNG) may be at most this large, and this long on its long edge. */
export const DEPTH_MAP_MAX_BYTES = 2 * 1024 * 1024;
export const DEPTH_MAP_MAX_EDGE_PX = 1024;
/** How far the map's aspect ratio may be from its photo's, as a share of the photo's. */
export const DEPTH_MAP_RATIO_TOLERANCE = 0.01;
/** Which file of a model photo to read back: the JPEG, or its depth map. */
export const photoFilePartSchema = z.enum(['photo', 'depth']);
export type PhotoFilePart = z.infer<typeof photoFilePartSchema>;
/** How long a signed link to a private photo works (§6.8: "a few minutes"). */
export const PHOTO_VIEW_SECONDS = 300;

/** The text fields sent with a photo upload (multipart). */
export const photoUploadFieldsSchema = z
  .strictObject({
    /** Made on the phone; sending the same photo again returns the one already saved. */
    clientId: z.uuid(),
    /** The occasion: which record the photo belongs to, and so which kinds it may be. */
    ownerType: photoOwnerTypeSchema,
    kind: photoKindSchema,
    ownerId: entityIdSchema,
    /** From the photo's EXIF, when it has one; a form field arrives as '' when empty. */
    takenAt: z.preprocess((value) => (value === '' ? null : value), timestampSchema.nullable()),
  })
  .superRefine((fields, ctx) => {
    if (!PHOTO_KINDS_BY_OWNER[fields.ownerType].includes(fields.kind)) {
      ctx.addIssue({ code: 'custom', path: ['kind'], params: { key: 'photoKindNotAllowed' } });
    }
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
  /** Pixels, read from the JPEG when it is uploaded; null for photos saved before that. */
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  /** Public address of the depth map of a model photo; null when it has none. */
  depthUrl: z.url().nullable(),
  /** The colour of the bike in a model photo; null when the photo serves every colour. */
  color: bikeColorSchema.nullable(),
  uploadedBy: z.object({ id: entityIdSchema, displayName: z.string() }),
  /** Only model photos can be hidden; evidence photos are never changed or removed. */
  hidden: z.boolean(),
});
export type Photo = z.infer<typeof photoSchema>;

/** Says which colour a model photo shows; null: it serves every colour. */
export const photoColorRequestSchema = z.strictObject({ color: bikeColorSchema.nullable() });
export type PhotoColorRequest = z.infer<typeof photoColorRequestSchema>;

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
