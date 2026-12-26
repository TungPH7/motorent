import { LivingPhotoError } from './living-photo-error';

/** The Cache API store of model files; a new version name drops every file of the old one. */
export const MODEL_CACHE_NAME = 'motorent-living-photo-models-v1';

const MODEL_CONTENT_TYPE = 'application/octet-stream';

/** `loaded` bytes so far, of `total` (null when the server does not say). */
export type ModelProgress = (loaded: number, total: number | null) => void;

/** The browser cache, or null where there is none (an insecure origin, some private windows). */
async function openCache(): Promise<Cache | null> {
  if (typeof caches === 'undefined') return null;
  try {
    return await caches.open(MODEL_CACHE_NAME);
  } catch {
    return null;
  }
}

/** The announced length, or null when absent or when it counts compressed bytes. */
function announcedLength(response: Response): number | null {
  const encoding = response.headers.get('Content-Encoding');
  if (encoding !== null && encoding !== 'identity') return null;
  const length = Number(response.headers.get('Content-Length') ?? Number.NaN);
  return Number.isSafeInteger(length) && length > 0 ? length : null;
}

/** Collects the chunks: straight into one buffer when the length is known (a model is ~100 MB). */
class ByteSink {
  private readonly whole: Uint8Array<ArrayBuffer> | null;
  private readonly chunks: Uint8Array[] = [];
  length = 0;

  constructor(total: number | null) {
    this.whole = total === null ? null : new Uint8Array(total);
  }

  push(chunk: Uint8Array): void {
    if (this.whole === null) {
      this.chunks.push(chunk);
    } else if (this.length + chunk.length > this.whole.length) {
      throw new LivingPhotoError('MODEL_DOWNLOAD_FAILED');
    } else {
      this.whole.set(chunk, this.length);
    }
    this.length += chunk.length;
  }

  bytes(): ArrayBuffer {
    if (this.whole !== null) return this.whole.buffer;
    const joined = new Uint8Array(this.length);
    let offset = 0;
    for (const chunk of this.chunks) {
      joined.set(chunk, offset);
      offset += chunk.length;
    }
    return joined.buffer;
  }
}

async function download(
  url: string,
  onProgress: ModelProgress,
  signal: AbortSignal,
): Promise<ArrayBuffer> {
  let response: Response;
  try {
    // no-store: the Cache API keeps the file; the HTTP cache would hold a second copy.
    response = await fetch(url, { signal, credentials: 'omit', cache: 'no-store' });
  } catch (cause) {
    signal.throwIfAborted();
    throw new LivingPhotoError('MODEL_DOWNLOAD_FAILED', { cause });
  }
  if (!response.ok || response.body === null) {
    await response.body?.cancel().catch(() => undefined);
    throw new LivingPhotoError('MODEL_DOWNLOAD_FAILED');
  }

  const total = announcedLength(response);
  const sink = new ByteSink(total);
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      sink.push(value);
      onProgress(sink.length, total);
      signal.throwIfAborted();
    }
  } catch (cause) {
    await reader.cancel().catch(() => undefined);
    signal.throwIfAborted();
    if (cause instanceof LivingPhotoError) throw cause;
    throw new LivingPhotoError('MODEL_DOWNLOAD_FAILED', { cause });
  }
  // A cut connection can end the stream early; a short file must never reach the cache.
  if (total !== null && sink.length !== total) throw new LivingPhotoError('MODEL_DOWNLOAD_FAILED');
  return sink.bytes();
}

/**
 * The bytes of a model file: from the browser cache when it is there (progress reports the full size
 * at once), else downloaded with progress and kept for next time. Rejects with the signal's reason
 * (an AbortError) when cancelled, and with MODEL_DOWNLOAD_FAILED when the file cannot be had whole.
 */
export async function fetchModel(
  url: string,
  onProgress: ModelProgress,
  signal: AbortSignal,
): Promise<ArrayBuffer> {
  signal.throwIfAborted();
  const cache = await openCache();
  const cached = await cache?.match(url).catch(() => undefined);
  if (cached !== undefined) {
    const model = await cached.arrayBuffer();
    signal.throwIfAborted();
    onProgress(model.byteLength, model.byteLength);
    return model;
  }

  const model = await download(url, onProgress, signal);
  const stored = new Response(model, {
    headers: { 'Content-Type': MODEL_CONTENT_TYPE, 'Content-Length': String(model.byteLength) },
  });
  // A full disk only means the next run downloads again.
  await cache?.put(url, stored).catch(() => undefined);
  signal.throwIfAborted();
  return model;
}
