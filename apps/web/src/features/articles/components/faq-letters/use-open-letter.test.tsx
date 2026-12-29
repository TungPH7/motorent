import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OpenLetter } from './open-letter';

const scrolled = vi.fn<(id: string) => void>();

function page() {
  return render(
    <>
      <a href="#question-two">To two</a>
      {/* Not a page of the test: only its address counts. */}
      <a href="https://motorent.test/en/faq#question-one">Away</a>
      <details id="question-one">
        <summary>One</summary>
      </details>
      <details id="question-two">
        <summary>Two</summary>
      </details>
      <details id="question-반납">
        <summary>Three</summary>
      </details>
      <h2 id="topic-rest">Rest</h2>
      <OpenLetter />
    </>,
  );
}
const open = () =>
  [...document.querySelectorAll('details')].filter((letter) => letter.open).map(({ id }) => id);
const goTo = (hash: string) =>
  act(() => {
    window.history.replaceState(null, '', `/en/faq${hash}`);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });

beforeEach(() => {
  scrolled.mockClear();
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled(this.id);
  };
  window.history.replaceState(null, '', '/en/faq');
});
afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('OpenLetter', () => {
  it('opens the letter the address names when the page loads, and brings it into view', () => {
    window.history.replaceState(null, '', `/en/faq#${encodeURIComponent('question-반납')}`);
    page();
    expect(open()).toEqual(['question-반납']);
    expect(scrolled).toHaveBeenCalledExactlyOnceWith('question-반납');
  });

  it('opens one more letter when the address changes, and leaves the others as they are', () => {
    page();
    expect(open()).toEqual([]);
    goTo('#question-one');
    goTo('#question-two');
    expect(open()).toEqual(['question-one', 'question-two']);
  });

  it('opens a letter from a link to it, also one the address already names', async () => {
    window.history.replaceState(null, '', '/en/faq#question-two');
    page();
    const letter = document.getElementById('question-two') as HTMLDetailsElement;
    letter.open = false;
    await userEvent.click(screen.getByRole('link', { name: 'To two' }));
    expect(letter.open).toBe(true);
  });

  it('does nothing for another id, a broken address or a link away', async () => {
    page();
    goTo('#topic-rest');
    goTo('#%E0%A4%A');
    goTo('#nowhere');
    screen.getByRole('link', { name: 'Away' }).addEventListener('click', (e) => e.preventDefault());
    await userEvent.click(screen.getByRole('link', { name: 'Away' }));
    expect(open()).toEqual([]);
    expect(scrolled).not.toHaveBeenCalled();
  });
});
