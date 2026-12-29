import { act, render, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as StoryGate from './use-story-gate';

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

/** The hook as a fresh document has it: the module remembers that the story has opened. */
let storyGate: typeof StoryGate;

const preloadView = () => vi.fn(() => Promise.resolve({}));

/** Renders the hook and hands it a sentinel, as the loader's <div ref> does. */
function gate(preload: () => Promise<unknown> = preloadView()) {
  const view = renderHook(() => storyGate.useStoryGate(preload));
  const sentinel = document.createElement('div');
  act(() => {
    view.result.current.ref(sentinel);
  });
  return { ...view, sentinel, preload };
}

/** A sentinel React owns, so unmounting runs the ref's cleanup and the hook's effects'. */
function Sentinel({ preload }: { preload: () => Promise<unknown> }) {
  const { ref } = storyGate.useStoryGate(preload);
  return createElement('div', { ref });
}

/** The document's load state the hook reads: complete unless a test says otherwise. */
const readyState = vi.fn<() => DocumentReadyState>(() => 'complete');

/** What the page's root says about scroll anchoring; empty when the browser decides. */
const rootAnchor = () => document.documentElement.style.getPropertyValue('overflow-anchor');

beforeEach(async () => {
  document.documentElement.removeAttribute('style');
  vi.resetModules();
  storyGate = await import('./use-story-gate');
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
    const { result, sentinel } = gate();
    expect(result.current.open).toBe(false);
    const [observer] = StubObserver.made;
    expect(observer?.options?.rootMargin).toBe(storyGate.STORY_MOUNT_MARGIN);
    expect(observer?.observed).toEqual([sentinel]);

    act(() => observer?.report(false));
    expect(result.current.open).toBe(false);
    act(() => observer?.report(true));
    expect(result.current.open).toBe(true);
  });

  it('opens for a reader anywhere below the sentinel, and half a screen above it', () => {
    const [top, right, bottom, left] = storyGate.STORY_MOUNT_MARGIN.split(' ');
    // Taller than any home page, so no jump lands beyond it (the End key, a fling).
    expect(top).toMatch(/^\d+px$/);
    expect(Number.parseInt(top ?? '', 10)).toBeGreaterThanOrEqual(100_000);
    // Below Lighthouse's first screens the sentinel still waits (home-first-paint.spec.ts).
    expect([right, bottom, left]).toEqual(['0px', '50%', '0px']);
  });

  it('is open from the first render once it has opened in this document', () => {
    const first = gate();
    act(() => StubObserver.made[0]?.report(true));
    first.unmount();

    const states: boolean[] = [];
    const { result } = renderHook(() => {
      const { ref, open } = storyGate.useStoryGate(preloadView());
      states.push(open);
      return { ref };
    });
    act(() => {
      result.current.ref(document.createElement('div'));
    });
    expect(states[0]).toBe(true);
    // Nothing left to watch for.
    expect(StubObserver.made).toHaveLength(1);
  });

  it('starts closed again when the reader left before it opened', () => {
    gate().unmount();
    expect(gate().result.current.open).toBe(false);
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

  it('keeps the browser from moving the reader while the story comes in, and no longer', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    const { result } = gate();
    expect(rootAnchor()).toBe('');
    act(() => StubObserver.made[0]?.report(true));
    expect(rootAnchor()).toBe('none');

    act(() => result.current.shown());
    // The next frame is the first to lay the story out: anchoring is still off for it.
    vi.advanceTimersToNextFrame();
    expect(rootAnchor()).toBe('none');
    vi.advanceTimersToNextFrame();
    expect(rootAnchor()).toBe('');
    vi.useRealTimers();
  });

  it('gives scroll anchoring back when the reader leaves before the story is shown', () => {
    const view = render(createElement(Sentinel, { preload: preloadView() }));
    act(() => StubObserver.made[0]?.report(true));
    expect(rootAnchor()).toBe('none');
    view.unmount();
    expect(rootAnchor()).toBe('');
  });

  it('leaves scroll anchoring alone where the story is open from the first render', () => {
    const first = gate();
    act(() => StubObserver.made[0]?.report(true));
    first.unmount();
    document.documentElement.removeAttribute('style');
    gate();
    expect(rootAnchor()).toBe('');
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
