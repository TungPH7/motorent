import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { flushPhotoQueue, nextAttemptIn, subscribePhotoQueue } from './photo-queue';
import { allQueuedPhotos, type QueuedPhoto } from './photo-queue-store';
import { afterPhotoSent } from './photos-query';
import { photosApi } from './photos-api';

/**
 * Sends the photo queue while A2 is open: at start (what an earlier visit left), when a photo is
 * added, when the network comes back, and when a retry is due. Safari on iPhone cannot send in the
 * background, so leaving the page with photos waiting asks first (§6.3.3).
 */
export function usePhotoQueueRunner(): void {
  const client = useQueryClient();
  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    let waiting = 0;
    const send = async (photo: QueuedPhoto) => {
      await photosApi.upload(photo);
      await afterPhotoSent(client, photo.ownerId);
    };
    const flush = async (everyPhoto = false) => {
      window.clearTimeout(timer);
      await flushPhotoQueue(send, new Date(), { now: everyPhoto });
      if (stopped) return;
      const wait = nextAttemptIn(await allQueuedPhotos(), new Date());
      if (wait !== null) timer = window.setTimeout(() => void flush(), wait);
    };
    const count = () => {
      void allQueuedPhotos().then((photos) => {
        waiting = photos.filter((photo) => photo.failure === null).length;
      });
    };
    const onOnline = () => void flush(true);
    const onLeave = (event: BeforeUnloadEvent) => {
      if (waiting > 0) event.preventDefault();
    };
    const unsubscribe = subscribePhotoQueue((event) => {
      count();
      if (event === 'enqueued') void flush();
    });
    window.addEventListener('online', onOnline);
    window.addEventListener('beforeunload', onLeave);
    count();
    void flush();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      unsubscribe();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, [client]);
}
