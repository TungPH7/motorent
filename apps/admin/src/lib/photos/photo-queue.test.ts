import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '~/lib/http/api-error';
import {
  countUnsentPhotos,
  enqueuePhoto,
  flushPhotoQueue,
  nextAttemptIn,
  type NewQueuedPhoto,
} from './photo-queue';
import { allQueuedPhotos, putQueuedPhoto } from './photo-queue-store';

/** The person signed in, who took the test photos. */
const ME = 'u-staff';

const photo = (clientId: string): NewQueuedPhoto => ({
  clientId,
  ownerType: 'CONTRACT',
  kind: 'ODOMETER',
  ownerId: 'contract-1',
  bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
  takenAt: null,
  takenById: ME,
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
    await flushPhotoQueue(send, start, { takenById: ME });
    expect(await allQueuedPhotos()).toMatchObject([{ clientId: 'a', attempts: 1, failure: null }]);
    // Too early for the next try: nothing is sent.
    await flushPhotoQueue(send, new Date(start.getTime() + 1_000), { takenById: ME });
    expect(send).toHaveBeenCalledTimes(1);
    await flushPhotoQueue(send, new Date(start.getTime() + MINUTE_MS), { takenById: ME });
    await flushPhotoQueue(send, new Date(start.getTime() + 10 * MINUTE_MS), { takenById: ME });
    expect(send).toHaveBeenCalledTimes(3);
    expect(await allQueuedPhotos()).toEqual([]);
  });

  it('stops sending a photo the api refuses, and says why', async () => {
    await enqueuePhoto(photo('bad'));
    const send = vi.fn(() => Promise.reject(new ApiError(422, 'PHOTO_INVALID')));
    await flushPhotoQueue(send, new Date(), { takenById: ME });
    expect(await allQueuedPhotos()).toMatchObject([
      { clientId: 'bad', failure: { code: 'PHOTO_INVALID' } },
    ]);
    await flushPhotoQueue(send, new Date(Date.now() + 10 * MINUTE_MS), { takenById: ME });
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
    await flushPhotoQueue(() => Promise.reject(new ApiError(0, 'NETWORK')), start, {
      takenById: ME,
    });
    expect(nextAttemptIn(await allQueuedPhotos(), start)).toBe(5_000);
    await flushPhotoQueue(
      () => Promise.reject(new ApiError(413, 'PHOTO_TOO_LARGE')),
      new Date(start.getTime() + MINUTE_MS),
      { takenById: ME },
    );
    expect(nextAttemptIn(await allQueuedPhotos(), start)).toBeNull();
  });

  it('sends every waiting photo at once when the network comes back, whatever its wait', async () => {
    const start = new Date('2026-12-20T02:00:00.000Z');
    await enqueuePhoto(photo('back'), start);
    await flushPhotoQueue(() => Promise.reject(new ApiError(0, 'NETWORK')), start, {
      takenById: ME,
    });
    const send = vi.fn(() => Promise.resolve());
    await flushPhotoQueue(send, new Date(start.getTime() + 1_000), { now: true, takenById: ME });
    expect(send).toHaveBeenCalledTimes(1);
    expect(await allQueuedPhotos()).toEqual([]);
  });

  it('sends only the photos of the person signed in', async () => {
    await enqueuePhoto({ ...photo('staff-photo'), takenById: 'u-staff' });
    await enqueuePhoto({ ...photo('owner-photo'), takenById: 'u-owner' });
    const sent: string[] = [];
    const send = (queued: { clientId: string }) => {
      sent.push(queued.clientId);
      return Promise.resolve();
    };
    await flushPhotoQueue(send, new Date(), { takenById: 'u-owner' });
    expect(sent).toEqual(['owner-photo']);
    expect((await allQueuedPhotos()).map((queued) => queued.clientId)).toEqual(['staff-photo']);
  });

  it('still sends a photo queued before photos named their taker', async () => {
    const at = new Date().toISOString();
    await putQueuedPhoto({
      clientId: 'old',
      ownerType: 'CONTRACT',
      kind: 'ODOMETER',
      ownerId: 'contract-1',
      bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
      takenAt: null,
      queuedAt: at,
      nextAttemptAt: at,
      attempts: 0,
      failure: null,
    });
    const send = vi.fn(() => Promise.resolve());
    await flushPhotoQueue(send, new Date(), { takenById: 'u-owner' });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("counts a person's unsent photos, refused ones included", async () => {
    await enqueuePhoto({ ...photo('waiting'), takenById: 'u-staff' });
    await enqueuePhoto({ ...photo('refused'), takenById: 'u-staff' });
    await enqueuePhoto({ ...photo('theirs'), takenById: 'u-owner' });
    await flushPhotoQueue(
      (queued) =>
        queued.clientId === 'refused'
          ? Promise.reject(new ApiError(413, 'PHOTO_TOO_LARGE'))
          : Promise.reject(new ApiError(0, 'NETWORK')),
      new Date(),
      { takenById: 'u-staff' },
    );
    expect(await countUnsentPhotos('u-staff')).toBe(2);
    expect(await countUnsentPhotos('u-owner')).toBe(1);
  });

  it('stops before the next photo once its taker has signed out', async () => {
    await enqueuePhoto(photo('first'));
    await enqueuePhoto(photo('second'));
    let signedIn = true;
    const sent: string[] = [];
    const send = (queued: { clientId: string }) => {
      sent.push(queued.clientId);
      // The first upload is under way when the person signs out and hands the phone over.
      signedIn = false;
      return Promise.resolve();
    };
    await flushPhotoQueue(send, new Date(), { takenById: ME, isCurrent: () => signedIn });
    expect(sent).toEqual(['first']);
    expect((await allQueuedPhotos()).map((queued) => queued.clientId)).toEqual(['second']);
  });
});
