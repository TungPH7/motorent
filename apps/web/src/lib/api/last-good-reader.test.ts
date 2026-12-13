// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { LastGoodReader } from './last-good-reader';

const FALLBACK = { name: 'safe' };

function setup(answers: (() => Promise<{ name: string }>)[]) {
  let now = 0;
  const read = vi.fn(() => {
    const answer = answers.shift();
    if (!answer) throw new Error('no more answers');
    return answer();
  });
  const warn = vi.fn();
  const reader = new LastGoodReader({
    read,
    fallback: FALLBACK,
    retryAfterMs: 30_000,
    now: () => now,
    warn,
    label: 'site',
  });
  return { reader, read, warn, advance: (ms: number) => (now += ms) };
}

describe('LastGoodReader', () => {
  it('keeps the last good answer when the api fails', async () => {
    const { reader, warn, advance } = setup([
      () => Promise.resolve({ name: 'good' }),
      () => Promise.reject(new Error('503')),
    ]);
    await expect(reader.get()).resolves.toEqual({ name: 'good' });
    advance(60_000);
    await expect(reader.get()).resolves.toEqual({ name: 'good' });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('falls back to a safe value before any good answer', async () => {
    const { reader } = setup([() => Promise.reject(new Error('down'))]);
    await expect(reader.get()).resolves.toBe(FALLBACK);
  });

  it('waits before asking a failing api again', async () => {
    const { reader, read, advance } = setup([
      () => Promise.reject(new Error('429')),
      () => Promise.resolve({ name: 'back' }),
    ]);
    await reader.get();
    advance(10_000);
    await expect(reader.get()).resolves.toBe(FALLBACK);
    expect(read).toHaveBeenCalledTimes(1);
    advance(20_000);
    await expect(reader.get()).resolves.toEqual({ name: 'back' });
    expect(read).toHaveBeenCalledTimes(2);
  });
});
