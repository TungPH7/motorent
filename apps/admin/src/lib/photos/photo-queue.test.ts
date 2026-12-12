import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '~/lib/http/api-error';
import { enqueuePhoto, flushPhotoQueue, nextAttemptIn, type NewQueuedPhoto } from './photo-queue';
import { allQueuedPhotos } from './photo-queue-store';

const photo = (clientId: string): NewQueuedPhoto => ({
  clientId,
  ownerType: 'CONTRACT',
  kind: 'ODOMETER',
  ownerId: 'contract-1',
  bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
  takenAt: null,
});

const MINUTE_MS = 60_000;

describe('photo queue', () => {
  it('keeps a photo through network failures and sends it once the network is back', async () => {
    const start = new Date('2026-12-20T02:00:00.000Z');
    await enqueuePhoto(photo('a'), start);
    const send = vi
      .fn<(queued: unknown) => Promise<void>>()
      .mockRejectedValueOnce(new ApiError(0, 'NETWORK'))
      .mockRejectedValueOnce(new ApiError(503, 'UNKNOWN'))
      .mockResolvedValueOnce(undefined);
    await flushPhotoQueue(send, start);
    expect(await allQueuedPhotos()).toMatchObject([{ clientId: 'a', attempts: 1, failure: null }]);
    // Too early for the next try: nothing is sent.
    await flushPhotoQueue(send, new Date(start.getTime() + 1_000));
    expect(send).toHaveBeenCalledTimes(1);
    await flushPhotoQueue(send, new Date(start.getTime() + MINUTE_MS));
    await flushPhotoQueue(send, new Date(start.getTime() + 10 * MINUTE_MS));
    expect(send).toHaveBeenCalledTimes(3);
    expect(await allQueuedPhotos()).toEqual([]);
  });

  it('stops sending a photo the api refuses, and says why', async () => {
    await enqueuePhoto(photo('bad'));
    const send = vi.fn(() => Promise.reject(new ApiError(422, 'PHOTO_INVALID')));
    await flushPhotoQueue(send);
    expect(await allQueuedPhotos()).toMatchObject([
      { clientId: 'bad', failure: { code: 'PHOTO_INVALID' } },
    ]);
    await flushPhotoQueue(send, new Date(Date.now() + 10 * MINUTE_MS));
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('keeps waiting photos when the page is opened again', async () => {
    await enqueuePhoto(photo('kept'));
    // A new page reads the same browser database.
    expect((await allQueuedPhotos()).map((queued) => queued.clientId)).toEqual(['kept']);
  });

  it('queues a photo once, however often it is added', async () => {
    await enqueuePhoto(photo('same'));
    await enqueuePhoto(photo('same'));
    expect(await allQueuedPhotos()).toHaveLength(1);
  });

  it('says when the next waiting photo may be sent, and nothing for refused ones', async () => {
    const start = new Date('2026-12-20T02:00:00.000Z');
    await enqueuePhoto(photo('late'), start);
    await flushPhotoQueue(() => Promise.reject(new ApiError(0, 'NETWORK')), start);
    expect(nextAttemptIn(await allQueuedPhotos(), start)).toBe(5_000);
    await flushPhotoQueue(
      () => Promise.reject(new ApiError(413, 'PHOTO_TOO_LARGE')),
      new Date(start.getTime() + MINUTE_MS),
    );
    expect(nextAttemptIn(await allQueuedPhotos(), start)).toBeNull();
  });

  it('sends every waiting photo at once when the network comes back, whatever its wait', async () => {
    const start = new Date('2026-12-20T02:00:00.000Z');
    await enqueuePhoto(photo('back'), start);
    await flushPhotoQueue(() => Promise.reject(new ApiError(0, 'NETWORK')), start);
    const send = vi.fn(() => Promise.resolve());
    await flushPhotoQueue(send, new Date(start.getTime() + 1_000), { now: true });
    expect(send).toHaveBeenCalledTimes(1);
    expect(await allQueuedPhotos()).toEqual([]);
  });
});
