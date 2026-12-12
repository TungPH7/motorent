import {
  PHOTO_KINDS_BY_OWNER,
  REQUIRED_PHOTO_KINDS,
  type Photo,
  type PhotoKind,
  type PhotoOwnerType,
} from '@motorent/contracts/photos';
import { useState } from 'react';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { usePhotos } from '~/lib/photos/photos-query';
import { usePhotoQueue } from '~/lib/photos/use-photo-queue';

export interface PhotoChecklistOwner {
  /** The occasion: the handover, the return, a side of a swap, an extension. */
  ownerType: PhotoOwnerType;
  ownerId: string;
  /** Required kinds the api does not have yet, as the contract reads them. */
  missingKinds: readonly PhotoKind[];
}

/**
 * The photos of one occasion: what the api has, what waits on this phone, what failed. A required
 * kind still missing is flagged; an optional one (damage) only counts its photos.
 */
export function usePhotoChecklist({ ownerType, ownerId, missingKinds }: PhotoChecklistOwner) {
  const t = useDynamicTranslations();
  const saved = usePhotos(ownerType, ownerId);
  /** Why the api refused a photo, in words. */
  const reasonOf = (code: string | undefined) =>
    t.has(`errors.${code ?? 'UNKNOWN'}`) ? t(`errors.${code ?? 'UNKNOWN'}`) : t('errors.UNKNOWN');
  const queue = usePhotoQueue({ ownerType, ownerId });
  const [viewing, setViewing] = useState<Photo | null>(null);
  const photos = saved.data?.data ?? [];
  const required = REQUIRED_PHOTO_KINDS[ownerType];
  return {
    rows: PHOTO_KINDS_BY_OWNER[ownerType].map((kind) => ({
      kind,
      missing: required.includes(kind) && missingKinds.includes(kind),
      photos: photos.filter((photo) => photo.kind === kind),
      pending: queue.pending.filter((photo) => photo.kind === kind).length,
      failed: queue.failed
        .filter((photo) => photo.kind === kind)
        .map((photo) => ({ clientId: photo.clientId, reason: reasonOf(photo.failure?.code) })),
    })),
    waiting: queue.pending.length,
    isSending: queue.isSending,
    sendNow: queue.sendNow,
    discard: (clientId: string) => void queue.discard(clientId),
    viewing,
    view: setViewing,
    closeView: () => setViewing(null),
  };
}
