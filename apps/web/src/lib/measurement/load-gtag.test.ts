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

  it('inserts when the idle time is over', () => {
    loadGtagWhenIdle(window, 'G-TEST1234', { idleTimeoutMs: IDLE_MS });
    vi.advanceTimersByTime(IDLE_MS);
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

  it('removes its listeners and timer once done, or when cancelled', () => {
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
});
