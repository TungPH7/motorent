import { describe, expect, it } from 'vitest';
import { allQueuedPhotos, getQueuedPhoto } from './photo-queue-store';

/** Writes a photo the way the first queue (before occasions) stored it. */
function writeVersionOnePhoto(record: object): Promise<void> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('motorent-admin', 1);
    opening.onupgradeneeded = () => {
      opening.result.createObjectStore('photo-uploads', { keyPath: 'clientId' });
    };
    opening.onerror = () => reject(opening.error ?? new Error('open failed'));
    opening.onsuccess = () => {
      const database = opening.result;
      const transaction = database.transaction('photo-uploads', 'readwrite');
      transaction.objectStore('photo-uploads').put(record);
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error ?? new Error('write failed'));
    };
  });
}

const oldRecord = (clientId: string, kind: string) => ({
  clientId,
  kind,
  ownerId: 'owner-1',
  bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
  takenAt: null,
  queuedAt: '2026-12-20T02:00:00.000Z',
  nextAttemptAt: '2026-12-20T02:00:00.000Z',
  attempts: 0,
  failure: null,
});

describe('photo queue store', () => {
  it('reads a photo queued before occasions as its old owner', async () => {
    await writeVersionOnePhoto(oldRecord('km', 'ODOMETER'));
    await writeVersionOnePhoto(oldRecord('licence', 'DRIVER_LICENSE'));
    expect(await getQueuedPhoto('km')).toMatchObject({ ownerType: 'CONTRACT' });
    expect(
      (await allQueuedPhotos()).map(({ clientId, ownerType }) => ({ clientId, ownerType })),
    ).toEqual([
      { clientId: 'km', ownerType: 'CONTRACT' },
      { clientId: 'licence', ownerType: 'DRIVER' },
    ]);
  });
});
