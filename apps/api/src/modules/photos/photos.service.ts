import { Injectable, type UnprocessableEntityException } from '@nestjs/common';
import {
  PHOTO_VIEW_SECONDS,
  SHOP_PHOTO_OWNER_ID,
  type Photo,
  type PhotoColorRequest,
  type PhotoFilePart,
  type PhotoListQuery,
  type PhotoListResponse,
  type PhotoOwnerType,
  type PhotoUploadFields,
  type PhotoView,
} from '@motorent/contracts/photos';
import { randomUUID } from 'node:crypto';
import { Clock } from '../../common/clock/clock';
import { isUniqueViolation, notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action, CaslAbilityFactory } from '../authz/casl-ability.factory';
import { StorageService } from '../storage/storage.service';
import { pngSize } from './png-size';
import {
  depthMapEdgeTooLong,
  depthMapFits,
  depthMapInvalid,
  depthMapMismatch,
  depthMapModelOnly,
  depthMapTooLong,
  depthStorageKeyFor,
  isHideablePhoto,
  isPublicOwner,
  isSinglePhotoKind,
  onlyModelPhotosColor,
  onlyModelPhotosHide,
  ownerOnly,
  PHOTO_INCLUDE,
  photoForbidden,
  photoFormatOf,
  photoInvalid,
  PNG_FORMAT,
  storageKeyFor,
  toPhoto,
  type PhotoWithUploader,
} from './photos.rules';

/** The depth map goes to S3 inside the transaction, so it gets longer than Prisma's 5 s. */
const DEPTH_MAP_TRANSACTION_TIMEOUT_MS = 20_000;

/** A photo saved, and whether this request saved it (or it was already there). */
export interface SavedPhoto {
  photo: Photo;
  created: boolean;
}

@Injectable()
export class PhotosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly storage: StorageService,
    private readonly abilities: CaslAbilityFactory,
    private readonly clock: Clock,
  ) {}

  /**
   * Saves a photo sent from the phone's queue. The same `clientId` sent again (the network dropped
   * after the first save) returns the photo already saved. The object is put in S3 before the row
   * exists, so a row never points at a missing photo.
   */
  async upload(
    actor: AuthUser,
    fields: PhotoUploadFields,
    file: Buffer | undefined,
  ): Promise<SavedPhoto> {
    const ownerType = fields.ownerType;
    this.assertMayHandle(actor, ownerType, Action.Create);
    const saved = await this.findByClientId(fields.clientId);
    if (saved) return { photo: saved, created: false };
    const format = file === undefined ? null : photoFormatOf(fields.kind, file);
    if (file === undefined || format === null) throw photoInvalid();
    if (
      ownerType !== 'ARTICLE' &&
      isPublicOwner(ownerType) &&
      !this.canManagePublic(actor, ownerType)
    )
      throw ownerOnly();
    await this.assertOwnerExists(ownerType, fields.ownerId);
    const size = format.size(file);

    const storageKey = storageKeyFor(ownerType, fields.ownerId, fields.clientId, format.extension);
    if (isPublicOwner(ownerType))
      await this.storage.putPublic(storageKey, file, format.contentType);
    else await this.storage.putPrivate(storageKey, file, format.contentType);

    try {
      const photo = await this.prisma.$transaction(async (tx) => {
        const row = await tx.photo.create({
          data: {
            clientId: fields.clientId,
            kind: fields.kind,
            ownerType,
            ownerId: fields.ownerId,
            storageKey,
            takenAt: fields.takenAt === null ? null : new Date(fields.takenAt),
            receivedAt: this.clock.now(),
            uploadedById: actor.userId,
            width: size?.width ?? null,
            height: size?.height ?? null,
          },
          include: PHOTO_INCLUDE,
        });
        const created = this.toView(row);
        if (isSinglePhotoKind(row.kind)) await this.replaceSinglePhotos(tx, actor.userId, row);
        await this.audit.record(tx, {
          actorId: actor.userId,
          action: 'PHOTO_UPLOADED',
          entityType: 'Photo',
          entityId: created.id,
          before: null,
          after: created,
        });
        return created;
      });
      return { photo, created: true };
    } catch (error) {
      // The same photo arrived twice at once: the other request saved it (same key, same bytes).
      const raced = isUniqueViolation(error) ? await this.findByClientId(fields.clientId) : null;
      if (raced) return { photo: raced, created: false };
      throw error;
    }
  }

  /** The photos of one contract, rider or model; hidden model photos only for the owner. */
  async list(actor: AuthUser, query: PhotoListQuery): Promise<PhotoListResponse> {
    this.assertMayHandle(actor, query.ownerType, Action.Read);
    const showHidden = query.ownerType === 'BIKE_MODEL' && this.canManageModels(actor);
    const rows = await this.prisma.photo.findMany({
      where: {
        ownerType: query.ownerType,
        ownerId: query.ownerId,
        ...(showHidden ? {} : { hidden: false }),
      },
      include: PHOTO_INCLUDE,
      orderBy: { receivedAt: 'asc' },
    });
    return { data: rows.map((row) => this.toView(row)) };
  }

  /**
   * Where to load a photo: a link signed for a few minutes for a private one, logged with who
   * asked (§6.8); the public address for a model photo.
   */
  async view(actor: AuthUser, id: string): Promise<PhotoView> {
    const row = await this.prisma.photo.findUnique({ where: { id } });
    if (!row) throw notFound('No such photo.');
    this.assertMayHandle(actor, row.ownerType, Action.Read);
    if (isPublicOwner(row.ownerType)) {
      return { url: this.storage.publicUrl(row.storageKey), expiresAt: null };
    }
    const now = this.clock.now();
    const url = await this.storage.privateViewUrl(row.storageKey, PHOTO_VIEW_SECONDS);
    await this.audit.record(this.prisma, {
      actorId: actor.userId,
      action: 'PHOTO_VIEWED',
      entityType: 'Photo',
      entityId: id,
      before: null,
      after: { kind: row.kind, ownerType: row.ownerType, ownerId: row.ownerId },
    });
    return { url, expiresAt: new Date(now.getTime() + PHOTO_VIEW_SECONDS * 1000).toISOString() };
  }

  /** Hides a public photo from the site; evidence photos are never changed (§6.3.1). */
  hide(actor: AuthUser, id: string): Promise<Photo> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.photo.findUnique({ where: { id }, include: PHOTO_INCLUDE });
      if (!current) throw notFound('No such photo.');
      if (!isHideablePhoto(current)) throw onlyModelPhotosHide();
      if (!this.canManagePublic(actor, current.ownerType)) throw ownerOnly();
      const row = await tx.photo.update({
        where: { id },
        data: { hidden: true },
        include: PHOTO_INCLUDE,
      });
      const photo = this.toView(row);
      await this.audit.record(tx, {
        actorId: actor.userId,
        action: 'PHOTO_HIDDEN',
        entityType: 'Photo',
        entityId: id,
        before: this.toView(current),
        after: photo,
      });
      return photo;
    });
  }

  /** Says which colour of the bike a model photo shows; the same answer again writes nothing. */
  setColor(actor: AuthUser, id: string, { color }: PhotoColorRequest): Promise<Photo> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.photo.findUnique({ where: { id }, include: PHOTO_INCLUDE });
      this.assertModelPhoto(actor, current, onlyModelPhotosColor);
      if (current.color === color) return this.toView(current);
      const row = await tx.photo.update({
        where: { id },
        data: { color },
        include: PHOTO_INCLUDE,
      });
      const photo = this.toView(row);
      await this.audit.record(tx, {
        actorId: actor.userId,
        action: 'PHOTO_COLOR_SET',
        entityType: 'Photo',
        entityId: id,
        before: this.toView(current),
        after: photo,
      });
      return photo;
    });
  }

  /**
   * Gives a model photo its depth map, replacing any before it. Each map gets a new key, because
   * the site's photo addresses are cached as immutable; the old object stays in S3.
   */
  setDepthMap(actor: AuthUser, id: string, file: Buffer | undefined): Promise<Photo> {
    return this.prisma.$transaction(
      async (tx) => {
        const current = await tx.photo.findUnique({ where: { id }, include: PHOTO_INCLUDE });
        this.assertModelPhoto(actor, current, depthMapModelOnly);
        const size = file === undefined ? null : pngSize(file);
        if (file === undefined || size === null) throw depthMapInvalid();
        if (depthMapTooLong(size)) throw depthMapEdgeTooLong();
        if (!depthMapFits(current, size)) throw depthMapMismatch();

        const depthStorageKey = depthStorageKeyFor(current, randomUUID());
        await this.storage.putPublic(depthStorageKey, file, PNG_FORMAT.contentType);
        const row = await tx.photo.update({
          where: { id },
          data: { depthStorageKey },
          include: PHOTO_INCLUDE,
        });
        const photo = this.toView(row);
        await this.audit.record(tx, {
          actorId: actor.userId,
          action: 'PHOTO_DEPTH_SET',
          entityType: 'Photo',
          entityId: id,
          before: this.toView(current),
          after: photo,
        });
        return photo;
      },
      { timeout: DEPTH_MAP_TRANSACTION_TIMEOUT_MS },
    );
  }

  /**
   * The bytes of a model photo or of its depth map, so A2 can work on them from its own origin.
   * Model photos only: evidence is read by signed link alone, which is logged.
   */
  async readFile(
    actor: AuthUser,
    id: string,
    part: PhotoFilePart,
  ): Promise<{ body: Buffer; contentType: string }> {
    const row = await this.prisma.photo.findUnique({ where: { id } });
    this.assertModelPhoto(actor, row, depthMapModelOnly);
    const key = part === 'depth' ? row.depthStorageKey : row.storageKey;
    const file = key === null ? null : await this.storage.getPublic(key);
    if (!file) throw notFound('No such file for this photo.');
    return file;
  }

  /** A model photo the actor may change; `otherKind` is the refusal for any other photo. */
  private assertModelPhoto<T extends Pick<PhotoWithUploader, 'kind'>>(
    actor: AuthUser,
    photo: T | null,
    otherKind: () => UnprocessableEntityException,
  ): asserts photo is T {
    if (!photo) throw notFound('No such photo.');
    if (photo.kind !== 'BIKE_MODEL') throw otherKind();
    if (!this.canManageModels(actor)) throw ownerOnly();
  }

  private toView(row: PhotoWithUploader): Photo {
    return toPhoto(row, (key) => this.storage.publicUrl(key));
  }

  private async findByClientId(clientId: string): Promise<Photo | null> {
    const row = await this.prisma.photo.findUnique({ where: { clientId }, include: PHOTO_INCLUDE });
    return row ? this.toView(row) : null;
  }

  /**
   * Who may touch a photo of this owner type: article photos follow the article rights (a writer
   * drafts them, staff have none); every other photo is evidence or shop data, so it needs the
   * contract rights, which a writer lacks.
   */
  private assertMayHandle(actor: AuthUser, ownerType: PhotoOwnerType, action: Action): void {
    const ability = this.abilities.createForUser(actor);
    const allowed =
      ownerType === 'ARTICLE'
        ? ability.can(action === Action.Create ? Action.Update : Action.Read, 'Article')
        : ability.can(action, 'Contract');
    if (!allowed) throw photoForbidden();
  }

  private canManageModels(actor: AuthUser): boolean {
    return this.abilities.createForUser(actor).can(Action.Update, 'BikeModel');
  }

  /** Model photos follow the model's rights, the shop's own photos the settings'. */
  private canManagePublic(actor: AuthUser, ownerType: PhotoOwnerType): boolean {
    if (ownerType === 'SHOP') {
      return this.abilities.createForUser(actor).can(Action.Update, 'ShopSettings');
    }
    return this.canManageModels(actor);
  }

  /** An owner has one live photo of a single kind: a new one hides those before it. */
  private async replaceSinglePhotos(
    tx: Prisma.TransactionClient,
    actorId: string,
    kept: PhotoWithUploader,
  ): Promise<void> {
    const { id, ownerType, ownerId, kind } = kept;
    const older = await tx.photo.findMany({
      where: { ownerType, ownerId, kind, hidden: false, id: { not: id } },
      include: PHOTO_INCLUDE,
    });
    for (const photo of older) {
      const hidden = await tx.photo.update({
        where: { id: photo.id },
        data: { hidden: true },
        include: PHOTO_INCLUDE,
      });
      await this.audit.record(tx, {
        actorId,
        action: 'PHOTO_HIDDEN',
        entityType: 'Photo',
        entityId: photo.id,
        before: this.toView(photo),
        after: this.toView(hidden),
      });
    }
  }

  /**
   * The record a photo is filed under must exist: the contract for its handover and its return,
   * the addendum for a swap or an extension, the rider, the model, the article.
   */
  private async assertOwnerExists(ownerType: PhotoOwnerType, ownerId: string): Promise<void> {
    const where = { where: { id: ownerId }, select: { id: true } } as const;
    const lookups: Record<PhotoOwnerType, () => Promise<{ id: string } | null>> = {
      CONTRACT: () => this.prisma.contract.findUnique(where),
      RETURN: () => this.prisma.contract.findUnique(where),
      SWAP_OLD: () => this.prisma.vehicleSwap.findUnique(where),
      SWAP_NEW: () => this.prisma.vehicleSwap.findUnique(where),
      EXTENSION: () => this.prisma.contractExtension.findUnique(where),
      DRIVER: () => this.prisma.driver.findUnique(where),
      BIKE_MODEL: () => this.prisma.bikeModel.findUnique(where),
      SHOP: () => Promise.resolve(ownerId === SHOP_PHOTO_OWNER_ID ? { id: ownerId } : null),
      ARTICLE: () => this.prisma.article.findUnique(where),
    };
    if (!(await lookups[ownerType]())) throw notFound('No such record for this photo.');
  }
}
