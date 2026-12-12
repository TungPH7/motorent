import { useEffect, useState } from 'react';
import {
  discardQueuedPhoto,
  isFlushingPhotoQueue,
  retryQueuedPhoto,
  sendQueuedPhotosNow,
  subscribePhotoQueue,
} from './photo-queue';
import type { PhotoOwnerType } from '@motorent/contracts/photos';
import { allQueuedPhotos, type QueuedPhoto } from './photo-queue-store';

/**
 * The photos still on this phone, of one record of one occasion or of all: waiting, or refused by
 * the api. A contract's handover and return photos share its id, so the occasion tells them apart.
 */
export function usePhotoQueue(owner?: { ownerType: PhotoOwnerType; ownerId: string }) {
  const ownerType = owner?.ownerType;
  const ownerId = owner?.ownerId;
  const [photos, setPhotos] = useState<QueuedPhoto[]>([]);
  const [isSending, setIsSending] = useState(false);
  useEffect(() => {
    let live = true;
    const read = () => {
      void allQueuedPhotos().then((all) => {
        if (!live) return;
        setPhotos(
          all.filter(
            (photo) =>
              ownerId === undefined || (photo.ownerId === ownerId && photo.ownerType === ownerType),
          ),
        );
        setIsSending(isFlushingPhotoQueue());
      });
    };
    read();
    const unsubscribe = subscribePhotoQueue(read);
    return () => {
      live = false;
      unsubscribe();
    };
  }, [ownerId, ownerType]);
  return {
    pending: photos.filter((photo) => photo.failure === null),
    failed: photos.filter((photo) => photo.failure !== null),
    isSending,
    retry: retryQueuedPhoto,
    sendNow: sendQueuedPhotosNow,
    discard: discardQueuedPhoto,
  };
}
