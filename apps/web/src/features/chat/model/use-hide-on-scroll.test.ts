import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHideOnScroll } from './use-hide-on-scroll';

let frames: FrameRequestCallback[] = [];

beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  setScroll(0);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function setScroll(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
}

/** Scrolls to y and lets the next frame run. */
function scrollTo(y: number) {
  act(() => {
    setScroll(y);
    window.dispatchEvent(new Event('scroll'));
    const pending = frames;
    frames = [];
    for (const frame of pending) frame(0);
  });
}

describe('useHideOnScroll', () => {
  it('hides on a scroll down past 8 px and shows on a scroll up', () => {
    const { result } = renderHook(() => useHideOnScroll());
    scrollTo(200);
    expect(result.current).toBe(true);
    scrollTo(190);
    expect(result.current).toBe(false);
  });

  it('ignores a jitter under 8 px', () => {
    const { result } = renderHook(() => useHideOnScroll());
    scrollTo(200);
    scrollTo(195);
    scrollTo(201);
    expect(result.current).toBe(true);
  });

  it('always shows near the top', () => {
    const { result } = renderHook(() => useHideOnScroll());
    scrollTo(200);
    scrollTo(230);
    expect(result.current).toBe(true);
    scrollTo(20);
    expect(result.current).toBe(false);
  });

  it('reads the scroll once per frame', () => {
    renderHook(() => useHideOnScroll());
    act(() => {
      for (const y of [60, 80, 100]) {
        setScroll(y);
        window.dispatchEvent(new Event('scroll'));
      }
    });
    expect(frames).toHaveLength(1);
  });
});
