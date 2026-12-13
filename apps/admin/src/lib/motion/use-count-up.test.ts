import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COUNT_UP_MS, useCountUp } from './use-count-up';

/** Whether the device asks for less motion, for this test. */
let reduced = false;

beforeEach(() => {
  reduced = false;
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: reduced && query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  );
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe('useCountUp', () => {
  it('counts from zero to the target in 1.1 s', () => {
    const { result } = renderHook(() => useCountUp(4_500_000));
    expect(result.current).toBe(0);
    advance(COUNT_UP_MS + 50);
    expect(result.current).toBe(4_500_000);
  });

  it('counts on from the shown number when the target changes', () => {
    const { result, rerender } = renderHook(({ target }) => useCountUp(target), {
      initialProps: { target: 10 },
    });
    advance(COUNT_UP_MS + 50);
    rerender({ target: 20 });
    expect(result.current).toBeGreaterThanOrEqual(10);
    advance(50);
    expect(result.current).toBeGreaterThanOrEqual(10);
    advance(COUNT_UP_MS);
    expect(result.current).toBe(20);
  });

  it('never goes past the target', () => {
    const { result } = renderHook(() => useCountUp(1_000));
    const seen: number[] = [];
    for (let step = 0; step < 30; step += 1) {
      advance(50);
      seen.push(result.current);
    }
    expect(Math.max(...seen)).toBe(1_000);
  });

  it('shows the target at once when motion is reduced', () => {
    reduced = true;
    const { result } = renderHook(() => useCountUp(750_000));
    expect(result.current).toBe(750_000);
  });
});
