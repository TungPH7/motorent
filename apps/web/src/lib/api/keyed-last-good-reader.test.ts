// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { KeyedLastGoodReader } from './keyed-last-good-reader';

const FRESH_FOR_MS = 45_000;
const RETRY_AFTER_MS = 30_000;

class Gone extends Error {}

function setup() {
  let now = 0;
  const warn = vi.fn();
  const reader = new KeyedLastGoodReader<string>({
    label: 'article',
    freshForMs: FRESH_FOR_MS,
    retryAfterMs: RETRY_AFTER_MS,
    isGone: (error) => error instanceof Gone,
    now: () => now,
    warn,
  });
  return { reader, warn, advance: (ms: number) => (now += ms) };
}

describe('KeyedLastGoodReader', () => {
  it('reads each key once while its answer is fresh', async () => {
    const { reader, advance } = setup();
    const readA = vi.fn(() => Promise.resolve('a1'));
    const readB = vi.fn(() => Promise.resolve('b1'));
    await expect(reader.get('a', readA)).resolves.toBe('a1');
    await expect(reader.get('b', readB)).resolves.toBe('b1');
    advance(FRESH_FOR_MS - 1);
    await expect(reader.get('a', readA)).resolves.toBe('a1');
    expect(readA).toHaveBeenCalledTimes(1);
    expect(readB).toHaveBeenCalledTimes(1);
  });

  it('keeps the old answer of a key when a later read fails, and leaves the api alone a while', async () => {
    const { reader, warn, advance } = setup();
    await reader.get('a', () => Promise.resolve('old'));
    advance(FRESH_FOR_MS);
    const failing = vi.fn(() => Promise.reject(new Error('down')));
    await expect(reader.get('a', failing)).resolves.toBe('old');
    expect(warn).toHaveBeenCalledTimes(1);
    advance(RETRY_AFTER_MS - 1);
    await expect(reader.get('a', failing)).resolves.toBe('old');
    expect(failing).toHaveBeenCalledTimes(1);
    advance(1);
    await expect(reader.get('a', () => Promise.resolve('new'))).resolves.toBe('new');
  });

  it('answers undefined for a key that never had a good answer', async () => {
    const { reader } = setup();
    await expect(reader.get('a', () => Promise.reject(new Error('down')))).resolves.toBeUndefined();
  });

  it('shares one read between requests that arrive together', async () => {
    const { reader } = setup();
    const read = vi.fn(() => Promise.resolve('x'));
    await Promise.all([reader.get('a', read), reader.get('a', read)]);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('forgets the keys retain does not list', async () => {
    const { reader } = setup();
    await reader.get('a', () => Promise.resolve('a1'));
    await reader.get('b', () => Promise.resolve('b1'));
    reader.retain(new Set(['b']));
    await expect(reader.get('a', () => Promise.reject(new Error('down')))).resolves.toBeUndefined();
    await expect(reader.get('b', () => Promise.reject(new Error('down')))).resolves.toBe('b1');
  });

  it('drops a key the source says is gone, and tells the callers', async () => {
    const { reader, advance } = setup();
    await reader.get('a', () => Promise.resolve('a1'));
    advance(FRESH_FOR_MS);
    await expect(reader.get('a', () => Promise.reject(new Gone('404')))).rejects.toBeInstanceOf(
      Gone,
    );
    await expect(reader.get('a', () => Promise.reject(new Error('down')))).resolves.toBeUndefined();
  });
});
