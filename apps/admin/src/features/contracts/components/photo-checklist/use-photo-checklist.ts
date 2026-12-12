import type { Contract } from '@motorent/contracts/contracts';
import { REQUIRED_CONTRACT_PHOTO_KINDS, type Photo } from '@motorent/contracts/photos';
import { useState } from 'react';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { usePhotos } from '~/lib/photos/photos-query';
import { usePhotoQueue } from '~/lib/photos/use-photo-queue';

/** The required photos of a contract: what the api has, what waits on this phone, what failed. */
export function usePhotoChecklist(contract: Contract) {
  const t = useDynamicTranslations();
  const saved = usePhotos('CONTRACT', contract.id);
  /** Why the api refused a photo, in words. */
  const reasonOf = (code: string | undefined) =>
    t.has(`errors.${code ?? 'UNKNOWN'}`) ? t(`errors.${code ?? 'UNKNOWN'}`) : t('errors.UNKNOWN');
  const queue = usePhotoQueue(contract.id);
  const [viewing, setViewing] = useState<Photo | null>(null);
  const photos = saved.data?.data ?? [];
  return {
    rows: REQUIRED_CONTRACT_PHOTO_KINDS.map((kind) => ({
      kind,
      missing: contract.missingPhotoKinds.includes(kind),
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
