import type { PhotoKind, PhotoOwnerType } from '@motorent/contracts/photos';
import { useState, type ChangeEvent } from 'react';
import { useTranslations } from 'use-intl';
import { useToast } from '~/components/ui/toast/use-toast';
import { useSession } from '~/features/auth/model/use-session';
import { compressPhoto } from '~/lib/photos/compress-photo';
import { longEdgeFor } from '~/lib/photos/long-edge';
import { enqueuePhoto } from '~/lib/photos/photo-queue';
import { readTakenAt } from '~/lib/photos/read-taken-at';

/** Takes the chosen photo: reads its capture time, compresses it, and queues it for sending. */
export function usePhotoButton(kind: PhotoKind, ownerType: PhotoOwnerType, ownerId: string) {
  const t = useTranslations('photos');
  const toast = useToast();
  const { user } = useSession();
  const [busy, setBusy] = useState(false);
  const take = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (file === undefined || user === null) return;
    setBusy(true);
    try {
      const [takenAt, compressed] = await Promise.all([
        readTakenAt(file),
        compressPhoto(file, {
          longEdgePx: longEdgeFor(kind),
          // The island is the one cut-out: it floats on the site's sky.
          keepTransparency: kind === 'BIKE_ISLAND',
        }),
      ]);
      await enqueuePhoto({
        clientId: crypto.randomUUID(),
        ownerType,
        kind,
        ownerId,
        bytes: await compressed.arrayBuffer(),
        takenAt,
        takenById: user.id,
      });
    } catch {
      toast.show(t('unreadable'), 'error');
    } finally {
      setBusy(false);
      // The same photo can be chosen again.
      input.value = '';
    }
  };
  return {
    busy,
    /** The photo is filed under who took it: the button waits until that is known. */
    ready: user !== null,
    onChange: (event: ChangeEvent<HTMLInputElement>) => void take(event.currentTarget),
  };
}
