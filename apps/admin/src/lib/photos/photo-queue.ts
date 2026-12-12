import { PHOTO_RETRY_DELAYS_MS } from '~/config/app-config';
import { ApiError } from '~/lib/http/api-error';
import {
  allQueuedPhotos,
  getQueuedPhoto,
  putQueuedPhoto,
  removeQueuedPhoto,
  type QueuedPhoto,
} from './photo-queue-store';

export type NewQueuedPhoto = Pick<
  QueuedPhoto,
  'clientId' | 'ownerType' | 'kind' | 'ownerId' | 'bytes' | 'takenAt'
>;

/**
 * `enqueued`: a photo was added (send it); `send-now`: staff asked to send what waits, whatever
 * its wait; `changed`: anything else (read the queue again).
 */
export type PhotoQueueEvent = 'enqueued' | 'send-now' | 'changed';

const listeners = new Set<(event: PhotoQueueEvent) => void>();
let flushing: Promise<void> | null = null;

export function subscribePhotoQueue(listener: (event: PhotoQueueEvent) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(event: PhotoQueueEvent): void {
  for (const listener of listeners) listener(event);
}

/** Staff tapped "Gửi ngay": the runner sends every waiting photo now. */
export function sendQueuedPhotosNow(): void {
  notify('send-now');
}

export function isFlushingPhotoQueue(): boolean {
  return flushing !== null;
}

/** Keeps a photo on the phone until it is sent; the same id twice stays one photo. */
export async function enqueuePhoto(photo: NewQueuedPhoto, now = new Date()): Promise<void> {
  if (await getQueuedPhoto(photo.clientId)) return;
  const at = now.toISOString();
  await putQueuedPhoto({ ...photo, queuedAt: at, nextAttemptAt: at, attempts: 0, failure: null });
  notify('enqueued');
}

/**
 * Failures worth trying again: no answer, a lapsed session (sent after signing in again), a
 * timeout, too many requests, a server error. Anything else the api refused for good.
 */
export function isRetryable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  const { status } = error;
  return status === 0 || status === 401 || status === 408 || status === 429 || status >= 500;
}

function retryDelay(attempts: number): number {
  const index = Math.min(attempts, PHOTO_RETRY_DELAYS_MS.length) - 1;
  return PHOTO_RETRY_DELAYS_MS[index] ?? PHOTO_RETRY_DELAYS_MS[0];
}

async function sendDue(
  send: (photo: QueuedPhoto) => Promise<void>,
  now: Date,
  all: boolean,
): Promise<void> {
  const due = (await allQueuedPhotos()).filter(
    (photo) => photo.failure === null && (all || Date.parse(photo.nextAttemptAt) <= now.getTime()),
  );
  for (const photo of due) {
    try {
      await send(photo);
      await removeQueuedPhoto(photo.clientId);
    } catch (error) {
      const attempts = photo.attempts + 1;
      await putQueuedPhoto(
        isRetryable(error)
          ? {
              ...photo,
              attempts,
              nextAttemptAt: new Date(now.getTime() + retryDelay(attempts)).toISOString(),
            }
          : {
              ...photo,
              attempts,
              failure: { code: error instanceof ApiError ? error.code : 'UNKNOWN' },
            },
      );
    }
    notify('changed');
  }
}

/**
 * Sends the photos that are due, one after another; one run at a time. `{ now: true }` sends every
 * waiting photo whatever its wait: the network just came back.
 */
export function flushPhotoQueue(
  send: (photo: QueuedPhoto) => Promise<void>,
  now = new Date(),
  options: { now?: boolean } = {},
): Promise<void> {
  flushing ??= sendDue(send, now, options.now === true).finally(() => {
    flushing = null;
    notify('changed');
  });
  notify('changed');
  return flushing;
}

/** Milliseconds until the next photo may be sent, or null when none is waiting to be sent. */
export function nextAttemptIn(photos: readonly QueuedPhoto[], now: Date): number | null {
  const waits = photos
    .filter((photo) => photo.failure === null)
    .map((photo) => Math.max(0, Date.parse(photo.nextAttemptAt) - now.getTime()));
  return waits.length === 0 ? null : Math.min(...waits);
}

/** Sends a refused photo again (after the reason was fixed), from now. */
export async function retryQueuedPhoto(clientId: string, now = new Date()): Promise<void> {
  const photo = await getQueuedPhoto(clientId);
  if (!photo) return;
  await putQueuedPhoto({ ...photo, failure: null, attempts: 0, nextAttemptAt: now.toISOString() });
  notify('enqueued');
}

/** Drops a photo from the phone; staff take it again. */
export async function discardQueuedPhoto(clientId: string): Promise<void> {
  await removeQueuedPhoto(clientId);
  notify('changed');
}
