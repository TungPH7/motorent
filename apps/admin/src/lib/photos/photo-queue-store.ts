import type { PhotoKind, PhotoOwnerType } from '@motorent/contracts/photos';

/** A compressed photo waiting on the phone until the api has it (§6.3.3, weak network). */
export interface QueuedPhoto {
  /** Made on the phone; the api returns the saved photo when it sees this id again. */
  clientId: string;
  /** The occasion: the handover, the return, a side of a swap, an extension, a rider, a model. */
  ownerType: PhotoOwnerType;
  kind: PhotoKind;
  ownerId: string;
  /** The JPEG (an island picture: WebP or PNG); bytes rather than a Blob, which some browsers stored badly in IndexedDB. */
  bytes: ArrayBuffer;
  takenAt: string | null;
  /**
   * Who took it: only they send it, so a photo never goes out under the next person's name.
   * Missing on photos queued before this was kept: whoever is signed in sends those.
   */
  takenById?: string | null;
  queuedAt: string;
  /** When it may be sent (again); ISO. */
  nextAttemptAt: string;
  attempts: number;
  /** Set when the api refused it for good (not a JPEG, too large): retake or discard. */
  failure: { code: string } | null;
}

const DB_NAME = 'motorent-admin';
/** 2: each photo names its occasion (`ownerType`). */
const DB_VERSION = 2;
const STORE = 'photo-uploads';

function request<T>(run: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    run.onsuccess = () => resolve(run.result);
    run.onerror = () => reject(run.error ?? new Error('IndexedDB request failed.'));
  });
}

/** Before occasions a licence went with its rider, a model photo with its model, the rest with the contract. */
function ownerTypeOfOldPhoto(kind: PhotoKind): PhotoOwnerType {
  if (kind === 'DRIVER_LICENSE') return 'DRIVER';
  if (kind === 'BIKE_MODEL') return 'BIKE_MODEL';
  return 'CONTRACT';
}

/** Version 1 photos still waiting get their occasion, so none is lost across the update. */
function addOccasions(store: IDBObjectStore): void {
  const cursor = store.openCursor();
  cursor.onsuccess = () => {
    const current = cursor.result;
    if (current === null) return;
    const photo = current.value as Omit<QueuedPhoto, 'ownerType'> & { ownerType?: PhotoOwnerType };
    if (photo.ownerType === undefined) {
      current.update({ ...photo, ownerType: ownerTypeOfOldPhoto(photo.kind) });
    }
    current.continue();
  };
}

function openDatabase(): Promise<IDBDatabase> {
  const opening = indexedDB.open(DB_NAME, DB_VERSION);
  opening.onupgradeneeded = (event) => {
    if (event.oldVersion < 1) {
      opening.result.createObjectStore(STORE, { keyPath: 'clientId' });
      return;
    }
    const upgrade = opening.transaction;
    if (event.oldVersion < 2 && upgrade !== null) addOccasions(upgrade.objectStore(STORE));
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
