// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { LastGoodReader } from './last-good-reader';

const FALLBACK = { name: 'safe' };
const FRESH_FOR_MS = 45_000;
const RETRY_AFTER_MS = 30_000;

function setup(answers: (() => Promise<{ name: string }>)[]) {
  let now = 0;
  const read = vi.fn(() => {
    const answer = answers.shift();
    if (!answer) throw new Error('no more answers');
    return answer();
  });
  const warn = vi.fn();
  const reader = new LastGoodReader({
    label: 'site',
    read,
    fallback: FALLBACK,
    freshForMs: FRESH_FOR_MS,
    retryAfterMs: RETRY_AFTER_MS,
    now: () => now,
    warn,
  });
  return { reader, read, warn, advance: (ms: number) => (now += ms) };
}

const ok = (name: string) => () => Promise.resolve({ name });
const fail = (message: string) => () => Promise.reject(new Error(message));

describe('LastGoodReader', () => {
  it('answers from memory for 45 s without reading again', async () => {
    const { reader, read, advance } = setup([ok('first')]);
    await expect(reader.get()).resolves.toEqual({ name: 'first' });
    advance(FRESH_FOR_MS - 1);
    await expect(reader.get()).resolves.toEqual({ name: 'first' });
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('reads again once the answer is older than 45 s, and the page waits for it', async () => {
    const { reader, read, advance } = setup([ok('first'), ok('second')]);
    await reader.get();
    advance(FRESH_FOR_MS);
    await expect(reader.get()).resolves.toEqual({ name: 'second' });
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('shares one read between requests that arrive together', async () => {
    let release: (value: { name: string }) => void = () => undefined;
    const { reader, read } = setup([() => new Promise((resolve) => (release = resolve))]);
    const both = Promise.all([reader.get(), reader.get()]);
    release({ name: 'once' });
    await expect(both).resolves.toEqual([{ name: 'once' }, { name: 'once' }]);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('keeps the last good answer and leaves the api alone 30 s after a failure', async () => {
    const { reader, read, warn, advance } = setup([ok('good'), fail('503'), ok('back')]);
    await reader.get();
    advance(FRESH_FOR_MS);
    await expect(reader.get()).resolves.toEqual({ name: 'good' });
    expect(warn).toHaveBeenCalledTimes(1);
    advance(RETRY_AFTER_MS - 1);
    await expect(reader.get()).resolves.toEqual({ name: 'good' });
    expect(read).toHaveBeenCalledTimes(2);
    advance(1);
    await expect(reader.get()).resolves.toEqual({ name: 'back' });
  });

  it('falls back to the safe value before any good answer', async () => {
    const { reader } = setup([fail('down')]);
    await expect(reader.get()).resolves.toBe(FALLBACK);
  });
});
