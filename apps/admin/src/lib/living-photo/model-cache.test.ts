import { afterEach, describe, expect, it, vi } from 'vitest';
import { LivingPhotoError } from './living-photo-error';
import { MODEL_CACHE_NAME, fetchModel } from './model-cache';

const URL_A = 'https://huggingface.co/org/model/resolve/main/onnx/model.onnx';
const FIRST_CHUNK = new Uint8Array([1, 2, 3]);
const SECOND_CHUNK = new Uint8Array([4, 5]);
const SIZE = FIRST_CHUNK.length + SECOND_CHUNK.length;

/** The Cache API as far as fetchModel uses it, kept in memory. */
class FakeCache {
  readonly entries = new Map<string, Response>();
  match(url: string): Promise<Response | undefined> {
    return Promise.resolve(this.entries.get(url)?.clone());
  }
  put(url: string, response: Response): Promise<void> {
    this.entries.set(url, response);
    return Promise.resolve();
  }
}

function installCache(): { cache: FakeCache; open: ReturnType<typeof vi.fn> } {
  const cache = new FakeCache();
  const open = vi.fn((_name: string) => Promise.resolve(cache));
  vi.stubGlobal('caches', { open });
  return { cache, open };
}

/** A model file sent in two chunks, as a slow network does. */
function modelResponse(init: { length?: string; status?: number } = {}): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(FIRST_CHUNK);
      controller.enqueue(SECOND_CHUNK);
      controller.close();
    },
  });
  const headers = new Headers();
  if (init.length !== undefined) headers.set('Content-Length', init.length);
  return new Response(body, { status: init.status ?? 200, headers });
}

function installFetch(respond: () => Response = () => modelResponse({ length: String(SIZE) })) {
  const fetchSpy = vi.fn((_url: string, _init?: RequestInit) => Promise.resolve(respond()));
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

const noProgress = () => undefined;
const live = () => new AbortController().signal;

describe('fetchModel', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('downloads a model once, keeps it in the browser cache, and reads it from there next time', async () => {
    const { cache, open } = installCache();
    const fetchSpy = installFetch();

    const first = await fetchModel(URL_A, noProgress, live());
    const second = await fetchModel(URL_A, noProgress, live());

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(MODEL_CACHE_NAME);
    expect(cache.entries.has(URL_A)).toBe(true);
    expect(Array.from(new Uint8Array(first))).toEqual([1, 2, 3, 4, 5]);
    expect(Array.from(new Uint8Array(second))).toEqual([1, 2, 3, 4, 5]);
  });

  it('reports the bytes as they arrive, and a cached model as complete at once', async () => {
    installCache();
    installFetch();
    const downloading = vi.fn();
    const cached = vi.fn();

    await fetchModel(URL_A, downloading, live());
    await fetchModel(URL_A, cached, live());

    expect(downloading.mock.calls).toEqual([
      [3, SIZE],
      [SIZE, SIZE],
    ]);
    expect(cached.mock.calls).toEqual([[SIZE, SIZE]]);
  });

  it('reports an unknown total when the server sends no length', async () => {
    installCache();
    installFetch(() => modelResponse());
    const progress = vi.fn();
    await fetchModel(URL_A, progress, live());
    expect(progress).toHaveBeenLastCalledWith(SIZE, null);
  });

  it('rejects with AbortError on an aborted signal, without downloading', async () => {
    installCache();
    const fetchSpy = installFetch();
    const controller = new AbortController();
    controller.abort();

    await expect(fetchModel(URL_A, noProgress, controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('stops a download cancelled half way and keeps nothing of it', async () => {
    const { cache } = installCache();
    installFetch();
    const controller = new AbortController();

    const download = fetchModel(URL_A, () => controller.abort(), controller.signal);

    await expect(download).rejects.toMatchObject({ name: 'AbortError' });
    expect(cache.entries.size).toBe(0);
  });

  it('fails with MODEL_DOWNLOAD_FAILED when the server refuses, and keeps nothing', async () => {
    const { cache } = installCache();
    installFetch(() => modelResponse({ status: 404 }));

    const error = await fetchModel(URL_A, noProgress, live()).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(LivingPhotoError);
    expect(error).toMatchObject({ code: 'MODEL_DOWNLOAD_FAILED' });
    expect(cache.entries.size).toBe(0);
  });

  it('never keeps a file shorter than the server announced', async () => {
    const { cache } = installCache();
    installFetch(() => modelResponse({ length: String(SIZE + 1) }));

    await expect(fetchModel(URL_A, noProgress, live())).rejects.toMatchObject({
      code: 'MODEL_DOWNLOAD_FAILED',
    });
    expect(cache.entries.size).toBe(0);
  });

  it('fails with MODEL_DOWNLOAD_FAILED when the network drops', async () => {
    installCache();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await expect(fetchModel(URL_A, noProgress, live())).rejects.toMatchObject({
      code: 'MODEL_DOWNLOAD_FAILED',
    });
  });

  it('still downloads when the browser has no cache storage', async () => {
    vi.stubGlobal('caches', undefined);
    const fetchSpy = installFetch();
    const model = await fetchModel(URL_A, noProgress, live());
    expect(model.byteLength).toBe(SIZE);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
