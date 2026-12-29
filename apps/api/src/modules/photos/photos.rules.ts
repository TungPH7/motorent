import {
  ForbiddenException,
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';
import {
  DEPTH_MAP_MAX_EDGE_PX,
  DEPTH_MAP_RATIO_TOLERANCE,
  SINGLE_PHOTO_KINDS,
  type Photo,
  type PhotoKind,
  type PhotoOwnerType,
} from '@motorent/contracts/photos';
import type { Prisma } from '../../generated/prisma/client';
import { jpegSize } from './jpeg-size';
import { isPng, pngSize } from './png-size';
import { isWebp, webpSize } from './webp-size';

/** The three bytes every JPEG starts with (SOI marker and the next marker's first byte). */
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const;

export function isJpeg(bytes: Buffer): boolean {
  return JPEG_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

/** A picture format the api stores: how to know it, what to call it, how to measure it. */
export interface PhotoFormat {
  extension: 'jpg' | 'png' | 'webp';
  contentType: string;
  matches: (bytes: Buffer) => boolean;
  size: (bytes: Buffer) => { width: number; height: number } | null;
}

const JPEG_FORMAT: PhotoFormat = {
  extension: 'jpg',
  contentType: 'image/jpeg',
  matches: isJpeg,
  size: jpegSize,
};

export const PNG_FORMAT: PhotoFormat = {
  extension: 'png',
  contentType: 'image/png',
  matches: isPng,
  size: pngSize,
};

const WEBP_FORMAT: PhotoFormat = {
  extension: 'webp',
  contentType: 'image/webp',
  matches: isWebp,
  size: webpSize,
};

/** An island picture is a cut-out, so it may be a format that keeps transparency. */
const ISLAND_FORMATS = [JPEG_FORMAT, PNG_FORMAT, WEBP_FORMAT] as const;

/** The format of an upload by its first bytes, or null when this kind of photo does not take it. */
export function photoFormatOf(kind: PhotoKind, bytes: Buffer): PhotoFormat | null {
  const accepted = kind === 'BIKE_ISLAND' ? ISLAND_FORMATS : [JPEG_FORMAT];
  return accepted.find((format) => format.matches(bytes)) ?? null;
}

const PREFIX_BY_OWNER: Record<PhotoOwnerType, string> = {
  CONTRACT: 'contracts',
  RETURN: 'returns',
  SWAP_OLD: 'swaps-old',
  SWAP_NEW: 'swaps-new',
  EXTENSION: 'extensions',
  DRIVER: 'drivers',
  BIKE_MODEL: 'bike-models',
  SHOP: 'shop',
  ARTICLE: 'articles',
};

/** Where a photo lives in its bucket; the phone's id is unique and known before the row exists. */
export function storageKeyFor(
  ownerType: PhotoOwnerType,
  ownerId: string,
  clientId: string,
  extension: PhotoFormat['extension'] = 'jpg',
): string {
  return `${PREFIX_BY_OWNER[ownerType]}/${ownerId}/${clientId}.${extension}`;
}

/** Where a model photo's depth map lives; the nonce gives each new map a new address. */
export function depthStorageKeyFor(photo: { storageKey: string }, nonce: string): string {
  return `${photo.storageKey.replace(/\.jpg$/, '')}.depth-${nonce}.png`;
}

export function depthMapTooLong(map: { width: number; height: number }): boolean {
  return Math.max(map.width, map.height) > DEPTH_MAP_MAX_EDGE_PX;
}

/** Whether a depth map may serve a photo; a photo of unknown size is judged on the edge alone. */
export function depthMapFits(
  photo: { width: number | null; height: number | null },
  map: { width: number; height: number },
): boolean {
  if (depthMapTooLong(map)) return false;
  if (photo.width === null || photo.height === null) return true;
  const ratio = photo.width / photo.height;
  return Math.abs(map.width / map.height - ratio) / ratio <= DEPTH_MAP_RATIO_TOLERANCE;
}

/**
 * Model photos and island pictures, article photos and the shop's own photos (WeChat QR, home hero)
 * are public (the site shows them); every other photo is evidence, kept private.
 */
export const isPublicOwner = (ownerType: PhotoOwnerType): boolean =>
  ownerType === 'BIKE_MODEL' || ownerType === 'SHOP' || ownerType === 'ARTICLE';

/** Whether a new photo of this kind replaces the one its owner had. */
export const isSinglePhotoKind = (kind: PhotoKind): boolean =>
  (SINGLE_PHOTO_KINDS as readonly PhotoKind[]).includes(kind);

/**
 * Photos the owner can hide from the site: model and article photos, island and hero pictures.
 * The WeChat QR is only replaced, and evidence photos are never changed.
 */
export const isHideablePhoto = ({
  ownerType,
  kind,
}: {
  ownerType: PhotoOwnerType;
  kind: PhotoKind;
}): boolean =>
  ownerType === 'BIKE_MODEL' ||
  ownerType === 'ARTICLE' ||
  kind === 'HOME_HERO_WIDE' ||
  kind === 'HOME_HERO_TALL';

export const PHOTO_INCLUDE = {
  uploadedBy: { select: { id: true, displayName: true } },
} satisfies Prisma.PhotoInclude;

export type PhotoWithUploader = Prisma.PhotoGetPayload<{ include: typeof PHOTO_INCLUDE }>;

export function toPhoto(row: PhotoWithUploader, publicUrl: (key: string) => string): Photo {
  const depthKey = row.ownerType === 'BIKE_MODEL' ? row.depthStorageKey : null;
  return {
    id: row.id,
    clientId: row.clientId,
    kind: row.kind,
    ownerType: row.ownerType,
    ownerId: row.ownerId,
    takenAt: row.takenAt?.toISOString() ?? null,
    receivedAt: row.receivedAt.toISOString(),
    uploadedBy: row.uploadedBy,
    hidden: row.hidden,
    width: row.width,
    height: row.height,
    depthUrl: depthKey === null ? null : publicUrl(depthKey),
    color: row.color,
  };
}

export function photoInvalid(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.PHOTO_INVALID,
    message: 'The upload is not a photo of an accepted format.',
    errors: [{ field: 'file', message: ERROR_CODES.PHOTO_INVALID }],
  });
}

export function photoTooLarge(): PayloadTooLargeException {
  return new PayloadTooLargeException({
    code: ERROR_CODES.PHOTO_TOO_LARGE,
    message: 'The upload is larger than a compressed photo can be.',
  });
}

export function depthMapInvalid(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.DEPTH_MAP_INVALID,
    message: 'The upload is not a PNG depth map.',
    errors: [{ field: 'file', message: ERROR_CODES.DEPTH_MAP_INVALID }],
  });
}

/** Over the byte limit (413), seen while the upload is read. */
export function depthMapFileTooLarge(): PayloadTooLargeException {
  return new PayloadTooLargeException({
    code: ERROR_CODES.DEPTH_MAP_TOO_LARGE,
    message: 'The depth map file is too large.',
  });
}

/** Over the pixel limit (422), seen once the PNG's header is read. */
export function depthMapEdgeTooLong(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.DEPTH_MAP_TOO_LARGE,
    message: 'The depth map is longer on its long edge than allowed.',
    errors: [{ field: 'file', message: ERROR_CODES.DEPTH_MAP_TOO_LARGE }],
  });
}

export function depthMapMismatch(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.DEPTH_MAP_MISMATCH,
    message: 'The depth map does not have the shape of the photo.',
    errors: [{ field: 'file', message: ERROR_CODES.DEPTH_MAP_MISMATCH }],
  });
}

export function depthMapModelOnly(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.DEPTH_MAP_MODEL_ONLY,
    message: 'Only model photos have a depth map.',
    errors: [{ field: 'id', message: ERROR_CODES.DEPTH_MAP_MODEL_ONLY }],
  });
}

export function photoForbidden(): ForbiddenException {
  return new ForbiddenException({
    code: ERROR_CODES.FORBIDDEN,
    message: 'Your role does not reach these photos.',
  });
}

export function ownerOnly(): ForbiddenException {
  return new ForbiddenException({
    code: ERROR_CODES.FORBIDDEN,
    message: 'Only the owner manages the photos the site shows.',
  });
}

export function onlyModelPhotosHide(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.VALIDATION_FAILED,
    message: 'This photo cannot be hidden: only model, article, island and hero photos can.',
    errors: [{ field: 'id', message: 'onlyModelPhotosHide' }],
  });
}

export function onlyModelPhotosColor(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.VALIDATION_FAILED,
    message: 'Only model photos have a colour.',
    errors: [{ field: 'id', message: 'onlyModelPhotosColor' }],
  });
}
