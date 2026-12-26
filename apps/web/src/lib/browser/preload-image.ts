/**
 * Loads and decodes an image without showing it, at low priority, so that what uses it next (a
 * CSS mask, a WebGL texture) finds it in the cache. Rejects when it cannot be shown (missing,
 * broken). An abort stops the download and rejects.
 */
export async function preloadImage(win: Window, url: string, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  const image = win.document.createElement('img');
  image.decoding = 'async';
  image.fetchPriority = 'low';
  const stop = () => image.removeAttribute('src');
  signal.addEventListener('abort', stop, { once: true });
  image.src = url;
  try {
    await image.decode();
  } finally {
    signal.removeEventListener('abort', stop);
  }
  signal.throwIfAborted();
}
