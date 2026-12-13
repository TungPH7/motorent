import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { flushPhotoQueue, isSentBy, nextAttemptIn, subscribePhotoQueue } from './photo-queue';
import { allQueuedPhotos, type QueuedPhoto } from './photo-queue-store';
import { afterPhotoSent } from './photos-query';
import { photosApi } from './photos-api';

/**
 * Sends the photo queue while A2 is open: when a photo is added and when a retry is due; and every
 * waiting photo, whatever its wait, at start (what an earlier visit left), when the network or the
 * page comes back, and when staff ask. Safari on iPhone cannot send in the background, so leaving
 * the page with photos waiting asks first (§6.3.3). Only the photos `userId` took are sent.
 */
export function usePhotoQueueRunner(userId: string): void {
  const client = useQueryClient();
  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    let waiting = 0;
    const send = async (photo: QueuedPhoto) => {
      await photosApi.upload(photo);
      // The screens reload on their own time: the next photo does not wait for them.
      void afterPhotoSent(client, photo.ownerId);
    };
    const flush = async (everyPhoto = false) => {
      window.clearTimeout(timer);
      await flushPhotoQueue(send, new Date(), {
        now: everyPhoto,
        takenById: userId,
        isCurrent: () => !stopped,
      });
      if (stopped) return;
      const mine = (await allQueuedPhotos()).filter((photo) => isSentBy(photo, userId));
      const wait = nextAttemptIn(mine, new Date());
      if (wait !== null) timer = window.setTimeout(() => void flush(), wait);
    };
    const count = () => {
      void allQueuedPhotos().then((photos) => {
        waiting = photos.filter(
          (photo) => photo.failure === null && isSentBy(photo, userId),
        ).length;
      });
    };
    const onOnline = () => void flush(true);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void flush(true);
    };
    const onLeave = (event: BeforeUnloadEvent) => {
      if (waiting > 0) event.preventDefault();
    };
    const unsubscribe = subscribePhotoQueue((event) => {
      count();
      if (event === 'enqueued') void flush();
      if (event === 'send-now') void flush(true);
    });
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('beforeunload', onLeave);
    count();
    void flush(true);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      unsubscribe();
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, [client, userId]);
}
