import type { PhotoKind } from '@motorent/contracts/photos';

/** A compressed photo waiting on the phone until the api has it (§6.3.3, weak network). */
export interface QueuedPhoto {
  /** Made on the phone; the api returns the saved photo when it sees this id again. */
  clientId: string;
  kind: PhotoKind;
  ownerId: string;
  /** The JPEG; bytes rather than a Blob, which some browsers stored badly in IndexedDB. */
  bytes: ArrayBuffer;
  takenAt: string | null;
  queuedAt: string;
  /** When it may be sent (again); ISO. */
  nextAttemptAt: string;
  attempts: number;
  /** Set when the api refused it for good (not a JPEG, too large): retake or discard. */
  failure: { code: string } | null;
}

const DB_NAME = 'motorent-admin';
const DB_VERSION = 1;
const STORE = 'photo-uploads';

function request<T>(run: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    run.onsuccess = () => resolve(run.result);
    run.onerror = () => reject(run.error ?? new Error('IndexedDB request failed.'));
  });
}

function openDatabase(): Promise<IDBDatabase> {
  const opening = indexedDB.open(DB_NAME, DB_VERSION);
  opening.onupgradeneeded = () => {
    opening.result.createObjectStore(STORE, { keyPath: 'clientId' });
  };
  return request(opening);
}

/** Runs one request in its own transaction; resolves once the transaction is committed. */
async function inStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const pending = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(pending.result);
      transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB failed.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB aborted.'));
    });
  } finally {
    database.close();
  }
}

export async function putQueuedPhoto(photo: QueuedPhoto): Promise<void> {
  await inStore('readwrite', (store) => store.put(photo));
}

export async function removeQueuedPhoto(clientId: string): Promise<void> {
  await inStore('readwrite', (store) => store.delete(clientId));
}

export async function getQueuedPhoto(clientId: string): Promise<QueuedPhoto | undefined> {
  return inStore('readonly', (store) => store.get(clientId) as IDBRequest<QueuedPhoto | undefined>);
}

/** Every photo still on the phone, oldest first. */
export async function allQueuedPhotos(): Promise<QueuedPhoto[]> {
  const photos = await inStore('readonly', (store) => store.getAll() as IDBRequest<QueuedPhoto[]>);
  return photos.sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
}
