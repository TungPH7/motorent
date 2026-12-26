import { render } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGiveWay } from './use-give-way';

const HERO_ID = 'home-hero';

class FakeObserver {
  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}

/** Records the hook's value at its first commit, before passive effects (subscriptions) run. */
function Probe({ targetId, seen }: { targetId: string; seen: boolean[] }) {
  const givingWay = useGiveWay(targetId);
  useLayoutEffect(() => {
    seen.push(givingWay);
  }, [givingWay, seen]);
  return null;
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useGiveWay', () => {
  it('gives way from the first commit of a client render, before the element is in the document', () => {
    // A client-side navigation back to the home page: the hero mounts in the same commit as the
    // dock, so it is not in the document yet while the dock renders.
    const seen: boolean[] = [];
    render(
      <>
        <section id={HERO_ID} />
        <Probe targetId={HERO_ID} seen={seen} />
      </>,
    );
    expect(seen[0]).toBe(true);
    // The observer has not reported yet: the hero still counts as on screen.
    expect(seen.at(-1)).toBe(true);
  });

  it('stops giving way once it finds no such element', () => {
    const seen: boolean[] = [];
    render(<Probe targetId="nowhere" seen={seen} />);
    expect(seen.at(-1)).toBe(false);
  });

  it('never gives way without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const seen: boolean[] = [];
    render(
      <>
        <section id={HERO_ID} />
        <Probe targetId={HERO_ID} seen={seen} />
      </>,
    );
    expect(seen).toEqual([false]);
  });
});
