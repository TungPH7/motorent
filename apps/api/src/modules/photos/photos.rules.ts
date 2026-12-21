import {
  ForbiddenException,
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Photo, PhotoOwnerType } from '@motorent/contracts/photos';
import type { Prisma } from '../../generated/prisma/client';

/** The three bytes every JPEG starts with (SOI marker and the next marker's first byte). */
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const;

export function isJpeg(bytes: Buffer): boolean {
  return JPEG_SIGNATURE.every((byte, index) => bytes[index] === byte);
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
): string {
  return `${PREFIX_BY_OWNER[ownerType]}/${ownerId}/${clientId}.jpg`;
}

/**
 * Model photos, article photos and the shop's WeChat QR are public (the site shows them); every
 * other photo is evidence, kept private.
 */
export const isPublicOwner = (ownerType: PhotoOwnerType): boolean =>
  ownerType === 'BIKE_MODEL' || ownerType === 'SHOP' || ownerType === 'ARTICLE';

/** Photos the owner can hide from the site; evidence photos are never changed. */
export const isHideableOwner = (ownerType: PhotoOwnerType): boolean =>
  ownerType === 'BIKE_MODEL' || ownerType === 'ARTICLE';

export const PHOTO_INCLUDE = {
  uploadedBy: { select: { id: true, displayName: true } },
} satisfies Prisma.PhotoInclude;

export type PhotoWithUploader = Prisma.PhotoGetPayload<{ include: typeof PHOTO_INCLUDE }>;

export function toPhoto(row: PhotoWithUploader): Photo {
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
  };
}

export function photoInvalid(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.PHOTO_INVALID,
    message: 'The upload is not a JPEG photo.',
    errors: [{ field: 'file', message: ERROR_CODES.PHOTO_INVALID }],
  });
}

export function photoTooLarge(): PayloadTooLargeException {
  return new PayloadTooLargeException({
    code: ERROR_CODES.PHOTO_TOO_LARGE,
    message: 'The upload is larger than a compressed photo can be.',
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
    message:
      'Evidence photos are never changed or removed; only model and article photos can be hidden.',
    errors: [{ field: 'id', message: 'onlyModelPhotosHide' }],
  });
}
