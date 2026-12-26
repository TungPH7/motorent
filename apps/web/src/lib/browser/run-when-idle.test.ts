import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runWhenIdle as run } from './run-when-idle';

const IDLE_MS = 3000;

// Every wait a test starts is cancelled after it: its listeners live on the shared window.
const cancels: (() => void)[] = [];
const runWhenIdle: typeof run = (...args) => {
  const cancel = run(...args);
  cancels.push(cancel);
  return cancel;
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const cancel of cancels.splice(0)) cancel();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('runWhenIdle', () => {
  it('runs once, on the first pointermove', () => {
    const task = vi.fn();
    runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
    expect(task).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('pointermove'));
    window.dispatchEvent(new Event('pointermove'));
    window.dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(IDLE_MS * 2);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it.each(['pointerdown', 'keydown', 'scroll', 'touchstart'])('also runs on %s', (type) => {
    const task = vi.fn();
    runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
    window.dispatchEvent(new Event(type));
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('listens only to the interactions it is given', () => {
    const task = vi.fn();
    runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS, events: ['pointerdown'] });
    window.dispatchEvent(new Event('pointermove'));
    expect(task).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('pointerdown'));
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('runs the idle time after the load event, not before', () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    const task = vi.fn();
    runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
    vi.advanceTimersByTime(IDLE_MS * 2);
    expect(task).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(IDLE_MS - 1);
    expect(task).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(task).toHaveBeenCalledTimes(1);
  });

  describe('a mouse that moves while the page loads', () => {
    it('waits for the load event, then runs', () => {
      const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
      const task = vi.fn();
      runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
      window.dispatchEvent(new Event('pointermove'));
      vi.advanceTimersByTime(IDLE_MS * 2);
      expect(task).not.toHaveBeenCalled();
      readyState.mockReturnValue('complete');
      window.dispatchEvent(new Event('load'));
      expect(task).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(IDLE_MS * 2);
      expect(task).toHaveBeenCalledTimes(1);
    });

    it('runs at once after the load event', () => {
      const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
      const task = vi.fn();
      runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
      readyState.mockReturnValue('complete');
      window.dispatchEvent(new Event('load'));
      expect(task).not.toHaveBeenCalled();
      window.dispatchEvent(new Event('pointermove'));
      expect(task).toHaveBeenCalledTimes(1);
    });

    it('does not hold back the other interactions', () => {
      vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
      const task = vi.fn();
      runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
      window.dispatchEvent(new Event('pointermove'));
      window.dispatchEvent(new Event('pointerdown'));
      expect(task).toHaveBeenCalledTimes(1);
      window.dispatchEvent(new Event('load'));
      expect(task).toHaveBeenCalledTimes(1);
    });

    it('does nothing at the load event once cancelled', () => {
      vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
      const task = vi.fn();
      const cancel = runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
      window.dispatchEvent(new Event('pointermove'));
      cancel();
      window.dispatchEvent(new Event('load'));
      vi.advanceTimersByTime(IDLE_MS * 2);
      expect(task).not.toHaveBeenCalled();
    });
  });

  it('counts the idle time from now when the page has already loaded', () => {
    const task = vi.fn();
    runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
    vi.advanceTimersByTime(IDLE_MS);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('does nothing once cancelled: no interaction, no idle time', () => {
    const task = vi.fn();
    const cancel = runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
    cancel();
    window.dispatchEvent(new Event('pointermove'));
    vi.advanceTimersByTime(IDLE_MS * 2);
    expect(task).not.toHaveBeenCalled();
  });

  describe('with requestIdleCallback', () => {
    const idle = { run: null as IdleRequestCallback | null };
    const cancelIdleCallback = vi.fn();

    beforeEach(() => {
      idle.run = null;
      vi.stubGlobal('requestIdleCallback', (callback: IdleRequestCallback) => {
        idle.run = callback;
        return 9;
      });
      vi.stubGlobal('cancelIdleCallback', cancelIdleCallback);
    });

    it('waits for the next idle moment after the idle time', () => {
      const task = vi.fn();
      runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
      vi.advanceTimersByTime(IDLE_MS - 1);
      expect(idle.run).toBeNull();
      vi.advanceTimersByTime(1);
      expect(task).not.toHaveBeenCalled();
      idle.run?.({ didTimeout: false, timeRemaining: () => 50 });
      expect(task).toHaveBeenCalledTimes(1);
    });

    it('cancels the idle request on the first interaction, or on cancel', () => {
      const task = vi.fn();
      runWhenIdle(window, task, { idleTimeoutMs: IDLE_MS });
      vi.advanceTimersByTime(IDLE_MS);
      window.dispatchEvent(new Event('pointermove'));
      expect(cancelIdleCallback).toHaveBeenCalledWith(9);
      expect(task).toHaveBeenCalledTimes(1);

      cancelIdleCallback.mockClear();
      const later = vi.fn();
      const cancel = runWhenIdle(window, later, { idleTimeoutMs: IDLE_MS });
      vi.advanceTimersByTime(IDLE_MS);
      cancel();
      expect(cancelIdleCallback).toHaveBeenCalledWith(9);
      // An idle callback the browser still delivers after the cancel does nothing.
      idle.run?.({ didTimeout: false, timeRemaining: () => 50 });
      expect(later).not.toHaveBeenCalled();
    });
  });
});
