import { act, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { ArticleContents } from './article-contents';

const ITEMS = [
  { id: 'section-route', text: 'The route' },
  { id: 'section-ride', text: 'Riding the pass' },
  { id: 'section-go', text: 'Before you go' },
];

/** The browser's observer: a test says which headings have passed the reading line. */
class FakeObserver {
  static last: FakeObserver | undefined;
  readonly seen: Element[] = [];
  disconnected = false;
  constructor(readonly report: IntersectionObserverCallback) {
    FakeObserver.last = this;
  }
  observe(element: Element) {
    this.seen.push(element);
  }
  disconnect() {
    this.disconnected = true;
  }
  passed(ids: string[], passed: boolean) {
    const entries = this.seen
      .filter(({ id }) => ids.includes(id))
      .map((target) => ({ target, isIntersecting: passed }));
    act(() => {
      this.report(
        entries as unknown as IntersectionObserverEntry[],
        this as unknown as IntersectionObserver,
      );
    });
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  FakeObserver.last = undefined;
});

const page = (
  <>
    <ArticleContents title="In this guide" items={ITEMS} />
    {ITEMS.map(({ id, text }) => (
      <h2 key={id} id={id}>
        {text}
      </h2>
    ))}
  </>
);
const current = () => [
  ...new Set(
    [...document.querySelectorAll('[aria-current]')].map((link) => link.getAttribute('href')),
  ),
];

describe('ArticleContents', () => {
  it('links to each section, in a list for a wide sheet and in a closed <details> for a phone', () => {
    renderWithIntl(page);
    const nav = screen.getByRole('navigation', { name: 'In this guide' });
    const details = nav.querySelector('details');
    expect(details?.open).toBe(false);
    expect(details?.querySelector('summary')).toHaveTextContent('In this guide');
    const lists = nav.querySelectorAll('ol');
    expect(lists).toHaveLength(2);
    for (const list of lists) {
      expect([...list.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(
        ITEMS.map(({ id }) => `#${id}`),
      );
    }
    expect(within(nav).getAllByText('The route').length).toBeGreaterThan(0);
  });

  it('marks nothing without JavaScript', () => {
    expect(renderToString(page)).not.toContain('aria-current');
  });

  it('marks the section being read: the last whose heading has passed the reading line', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const { unmount } = renderWithIntl(page);
    const observer = FakeObserver.last;
    if (!observer) throw new Error('nothing observed');
    expect(observer.seen.map(({ id }) => id)).toEqual(ITEMS.map(({ id }) => id));
    observer.passed(
      ITEMS.map(({ id }) => id),
      false,
    );
    // At the top of the page the first section is next, as drawn.
    expect(current()).toEqual(['#section-route']);
    // A leap over a section, as a link makes: both have passed.
    observer.passed(['section-route', 'section-ride'], true);
    expect(current()).toEqual(['#section-ride']);
    observer.passed(['section-ride'], false);
    expect(current()).toEqual(['#section-route']);
    unmount();
    expect(observer.disconnected).toBe(true);
  });

  it('marks the last section at the end of the page, though its heading stays below the line', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    renderWithIntl(page);
    FakeObserver.last?.passed(
      ITEMS.map(({ id }) => id),
      false,
    );
    const scrollTo = (y: number) => {
      vi.stubGlobal('scrollY', y);
      act(() => void window.dispatchEvent(new Event('scroll')));
    };
    vi.stubGlobal('innerHeight', 900);
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2000);
    scrollTo(1000);
    expect(current()).toEqual(['#section-route']);
    // Browsers stop a fraction of a pixel short of the end.
    scrollTo(1099.5);
    expect(current()).toEqual(['#section-go']);
    scrollTo(900);
    expect(current()).toEqual(['#section-route']);
  });

  it('marks the first section on a page too short to scroll', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    renderWithIntl(page);
    FakeObserver.last?.passed(
      ITEMS.map(({ id }) => id),
      false,
    );
    expect(current()).toEqual(['#section-route']);
  });

  it('is there all the same in a browser without an observer', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    renderWithIntl(page);
    expect(current()).toEqual([]);
  });

  it('is no list for one section, or none', () => {
    const { container, rerender } = renderWithIntl(
      <ArticleContents title="In this guide" items={ITEMS.slice(0, 1)} />,
    );
    expect(container).toBeEmptyDOMElement();
    rerender(<ArticleContents title="In this guide" items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
