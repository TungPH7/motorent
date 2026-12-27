import { act, render, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORY_MOUNT_MARGIN, useStoryGate } from './use-story-gate';

/** An IntersectionObserver that records how it was made and lets the test report entries. */
class StubObserver {
  static made: StubObserver[] = [];
  readonly observed: Element[] = [];
  disconnected = false;

  constructor(
    readonly callback: IntersectionObserverCallback,
    readonly options: IntersectionObserverInit | undefined,
  ) {
    StubObserver.made.push(this);
  }

  observe(target: Element) {
    this.observed.push(target);
  }

  unobserve() {}

  disconnect() {
    this.disconnected = true;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  /** Reports the sentinel inside (or outside) the observer's margin. */
  report(isIntersecting: boolean) {
    const target = this.observed[0] ?? document.body;
    const entry = { isIntersecting, target } as unknown as IntersectionObserverEntry;
    this.callback([entry], this as unknown as IntersectionObserver);
  }
}

const preloadView = () => vi.fn(() => Promise.resolve({}));

/** Renders the hook and hands it a sentinel, as the loader's <div ref> does. */
function gate(preload: () => Promise<unknown> = preloadView()) {
  const view = renderHook(() => useStoryGate(preload));
  const sentinel = document.createElement('div');
  act(() => {
    view.result.current.ref(sentinel);
  });
  return { ...view, sentinel, preload };
}

/** A sentinel React owns, so unmounting runs the ref's cleanup and the hook's effects'. */
function Sentinel({ preload }: { preload: () => Promise<unknown> }) {
  const { ref } = useStoryGate(preload);
  return createElement('div', { ref });
}

/** The document's load state the hook reads: complete unless a test says otherwise. */
const readyState = vi.fn<() => DocumentReadyState>(() => 'complete');

beforeEach(() => {
  StubObserver.made = [];
  vi.stubGlobal('IntersectionObserver', StubObserver);
  vi.spyOn(document, 'readyState', 'get').mockImplementation(() => readyState());
  readyState.mockReturnValue('complete');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useStoryGate', () => {
  it('stays closed until the sentinel nears the viewport', () => {
    expect(STORY_MOUNT_MARGIN).toBe('0px 0px 50% 0px');
    const { result, sentinel } = gate();
    expect(result.current.open).toBe(false);
    const [observer] = StubObserver.made;
    expect(observer?.options?.rootMargin).toBe(STORY_MOUNT_MARGIN);
    expect(observer?.observed).toEqual([sentinel]);

    act(() => observer?.report(false));
    expect(result.current.open).toBe(false);
    act(() => observer?.report(true));
    expect(result.current.open).toBe(true);
  });

  it('opens once and stops observing', () => {
    const { result, rerender } = gate();
    const [observer] = StubObserver.made;
    act(() => observer?.report(true));
    expect(observer?.disconnected).toBe(true);

    act(() => observer?.report(false));
    rerender();
    expect(result.current.open).toBe(true);
    expect(StubObserver.made).toHaveLength(1);
  });

  it('does not observe before the window has loaded', () => {
    readyState.mockReturnValue('loading');
    const { result, sentinel } = gate();
    expect(StubObserver.made).toEqual([]);
    expect(result.current.open).toBe(false);

    readyState.mockReturnValue('complete');
    act(() => {
      window.dispatchEvent(new Event('load'));
    });
    const [observer] = StubObserver.made;
    expect(observer?.observed).toEqual([sentinel]);
    act(() => observer?.report(true));
    expect(result.current.open).toBe(true);
  });

  it('observes at once when the window has already loaded', () => {
    const { sentinel } = gate();
    expect(StubObserver.made).toHaveLength(1);
    expect(StubObserver.made[0]?.observed).toEqual([sentinel]);
  });

  it('opens at once without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { result } = gate();
    expect(result.current.open).toBe(true);
  });

  it('the first scroll preloads the view, once', () => {
    const { preload } = gate();
    expect(preload).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('scroll'));
    });
    expect(preload).toHaveBeenCalledOnce();
  });

  it('unmounting before load or before it opens removes the listeners and the observer', () => {
    readyState.mockReturnValue('loading');
    const preload = preloadView();
    render(createElement(Sentinel, { preload })).unmount();
    act(() => {
      window.dispatchEvent(new Event('load'));
      window.dispatchEvent(new Event('scroll'));
    });
    expect(StubObserver.made).toEqual([]);
    expect(preload).not.toHaveBeenCalled();

    readyState.mockReturnValue('complete');
    const view = render(createElement(Sentinel, { preload }));
    const [observer] = StubObserver.made;
    expect(observer?.disconnected).toBe(false);
    view.unmount();
    expect(observer?.disconnected).toBe(true);
  });

  it('a preload that rejects does not surface an unhandled rejection', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    // A plain function: a vi.fn mock would handle the promise it returns, to record its result.
    let calls = 0;
    const preload = () => {
      calls += 1;
      return Promise.reject(new Error('chunk gone'));
    };
    gate(preload);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    // Node reports an unhandled rejection once the microtasks have run, before the next timer.
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off('unhandledRejection', unhandled);
    expect(calls).toBe(1);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
