import { act, render } from '@testing-library/react';
import { createElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST_VIEW_THRESHOLD, useFirstView, type Reveal } from './use-first-view';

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

  /** Reports the element with this share of it in view. */
  report(ratio: number) {
    const target = this.observed[0] ?? document.body;
    const entry = {
      isIntersecting: ratio > 0,
      intersectionRatio: ratio,
      target,
    } as unknown as IntersectionObserverEntry;
    this.callback([entry], this as unknown as IntersectionObserver);
  }
}

/** Every value of `reveal` the element was rendered with, in order. */
let renders: Reveal[] = [];

/** An element that carries the hook's ref and shows its state, as a frame's view does. */
function Watched() {
  const { ref, reveal } = useFirstView<HTMLDivElement>();
  renders.push(reveal);
  return createElement('div', { ref, 'data-reveal': reveal });
}

const mount = () => render(createElement(Watched)).container.firstElementChild;

/** matchMedia reporting reduced motion (or not) to the hook. */
function prefersReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

beforeEach(() => {
  renders = [];
  StubObserver.made = [];
  vi.stubGlobal('IntersectionObserver', StubObserver);
  prefersReducedMotion(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useFirstView', () => {
  it('stays still without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const element = mount();
    expect(element).toHaveAttribute('data-reveal', 'still');
    expect(renders.every((reveal) => reveal === 'still')).toBe(true);
  });

  it('stays still with reduced motion', () => {
    prefersReducedMotion(true);
    const element = mount();
    expect(element).toHaveAttribute('data-reveal', 'still');
    expect(StubObserver.made).toEqual([]);
  });

  it('is still on the server and while hydrating, armed after mount', () => {
    const html = renderToString(createElement(Watched));
    expect(html).toContain('data-reveal="still"');
    const host = document.createElement('div');
    host.innerHTML = html;
    document.body.append(host);
    renders = [];
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(host, createElement(Watched));
    });
    // The hydrating render matches the server's HTML; the next one hides it, armed.
    expect(renders[0]).toBe('still');
    expect(host.firstElementChild).toHaveAttribute('data-reveal', 'armed');
    act(() => root?.unmount());
    host.remove();
  });

  it('arms after mount and is seen at the first intersection, once', () => {
    const element = mount();
    // A view the client renders itself is armed from its first render: it never shows, then hides.
    expect(renders[0]).toBe('armed');
    expect(element).toHaveAttribute('data-reveal', 'armed');
    const [observer] = StubObserver.made;
    expect(observer?.options?.threshold).toBe(FIRST_VIEW_THRESHOLD);
    expect(FIRST_VIEW_THRESHOLD).toBe(0.3);
    expect(observer?.observed).toEqual([element]);

    act(() => observer?.report(0.1));
    expect(element).toHaveAttribute('data-reveal', 'armed');
    act(() => observer?.report(0.4));
    expect(element).toHaveAttribute('data-reveal', 'seen');
    expect(observer?.disconnected).toBe(true);

    // Leaving the view does not hide it again.
    act(() => observer?.report(0));
    expect(element).toHaveAttribute('data-reveal', 'seen');
    expect(StubObserver.made).toHaveLength(1);
  });

  it('stops observing when the element goes', () => {
    const view = render(createElement(Watched));
    const [observer] = StubObserver.made;
    expect(observer?.disconnected).toBe(false);
    view.unmount();
    expect(observer?.disconnected).toBe(true);
  });
});
