import { useEffect, useState } from 'react';
import {
  discardQueuedPhoto,
  isFlushingPhotoQueue,
  retryQueuedPhoto,
  sendQueuedPhotosNow,
  subscribePhotoQueue,
} from './photo-queue';
import { allQueuedPhotos, type QueuedPhoto } from './photo-queue-store';

/** The photos still on this phone, of one owner or of all: waiting, or refused by the api. */
export function usePhotoQueue(ownerId?: string) {
  const [photos, setPhotos] = useState<QueuedPhoto[]>([]);
  const [isSending, setIsSending] = useState(false);
  useEffect(() => {
    let live = true;
    const read = () => {
      void allQueuedPhotos().then((all) => {
        if (!live) return;
        setPhotos(all.filter((photo) => ownerId === undefined || photo.ownerId === ownerId));
        setIsSending(isFlushingPhotoQueue());
      });
    };
    read();
    const unsubscribe = subscribePhotoQueue(read);
    return () => {
      live = false;
      unsubscribe();
    };
  }, [ownerId]);
  return {
    pending: photos.filter((photo) => photo.failure === null),
    failed: photos.filter((photo) => photo.failure !== null),
    isSending,
    retry: retryQueuedPhoto,
    sendNow: sendQueuedPhotosNow,
    discard: discardQueuedPhoto,
  };
}
