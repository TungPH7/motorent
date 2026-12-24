import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadGtagWhenIdle as load } from './load-gtag';

const IDLE_MS = 4000;

// Every loader a test starts is cancelled after it: its listeners live on the shared window.
const cancels: (() => void)[] = [];
const loadGtagWhenIdle: typeof load = (...args) => {
  const cancel = load(...args);
  cancels.push(cancel);
  return cancel;
};

const scripts = () => document.head.querySelectorAll('script[src*="googletagmanager"]');

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const cancel of cancels.splice(0)) cancel();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.head.innerHTML = '';
});

describe('loadGtagWhenIdle', () => {
  it('inserts nothing before the first interaction or the idle time', () => {
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
    vi.advanceTimersByTime(IDLE_MS - 1);
    expect(scripts()).toHaveLength(0);
  });

  it('inserts one async script on the first pointerdown, and only once', () => {
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
    window.dispatchEvent(new Event('pointerdown'));
    window.dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(IDLE_MS * 2);
    expect(scripts()).toHaveLength(1);
    const script = scripts()[0] as HTMLScriptElement;
    expect(script.async).toBe(true);
    expect(script.src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST1234');
  });

  it.each(['keydown', 'scroll', 'touchstart'])('also starts on %s', (type) => {
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
    window.dispatchEvent(new Event(type));
    expect(scripts()).toHaveLength(1);
  });

  it('inserts when the idle time is over (no requestIdleCallback)', () => {
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
    vi.advanceTimersByTime(IDLE_MS);
    expect(scripts()).toHaveLength(1);
  });

  it('inserts at once when asked to (an ad landing)', () => {
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS, immediate: true });
    expect(scripts()).toHaveLength(1);
  });

  it('waits for the load event first when the page is still loading', () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
    vi.advanceTimersByTime(IDLE_MS * 2);
    expect(scripts()).toHaveLength(0);
    window.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(IDLE_MS);
    expect(scripts()).toHaveLength(1);
  });

  it('does not insert a second script when gtag.js is already on the page', () => {
    const existing = document.createElement('script');
    existing.src = 'https://www.googletagmanager.com/gtag/js?id=G-OTHER123';
    document.head.appendChild(existing);
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS, immediate: true });
    expect(scripts()).toHaveLength(1);
  });

  it('removes its listeners once done, and does nothing after being cancelled', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
    window.dispatchEvent(new Event('pointerdown'));
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
    const cancel = loadGtagWhenIdle(window, 'G-OTHER123', { idleTimeoutMs: IDLE_MS });
    cancel();
    vi.advanceTimersByTime(IDLE_MS * 2);
    window.dispatchEvent(new Event('pointerdown'));
    expect(scripts()).toHaveLength(1);
  });

  describe('with requestIdleCallback', () => {
    const idle = { run: null as IdleRequestCallback | null };
    const cancelIdleCallback = vi.fn();

    beforeEach(() => {
      idle.run = null;
      vi.stubGlobal('requestIdleCallback', (callback: IdleRequestCallback) => {
        idle.run = callback;
        return 7;
      });
      vi.stubGlobal('cancelIdleCallback', cancelIdleCallback);
    });

    it('does not ask for an idle moment before the idle time, then loads when it comes', () => {
      loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
      vi.advanceTimersByTime(IDLE_MS - 1);
      expect(idle.run).toBeNull();
      vi.advanceTimersByTime(1);
      expect(idle.run).not.toBeNull();
      expect(scripts()).toHaveLength(0);
      idle.run?.({ didTimeout: false, timeRemaining: () => 50 });
      expect(scripts()).toHaveLength(1);
    });

    it('cancels the idle request when the guest interacts first, or on cancel', () => {
      loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
      vi.advanceTimersByTime(IDLE_MS);
      window.dispatchEvent(new Event('pointerdown'));
      expect(cancelIdleCallback).toHaveBeenCalledWith(7);
      expect(scripts()).toHaveLength(1);
      cancelIdleCallback.mockClear();
      const cancel = loadGtagWhenIdle(window, 'G-OTHER123', { idleTimeoutMs: IDLE_MS });
      vi.advanceTimersByTime(IDLE_MS);
      cancel();
      expect(cancelIdleCallback).toHaveBeenCalledWith(7);
    });
  });
});
