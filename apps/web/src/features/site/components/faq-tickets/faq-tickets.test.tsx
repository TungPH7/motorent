import { join } from 'node:path';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { locales, type Locale } from '~/config/i18n';
import type { HomeFaqItem } from '~/lib/articles/home-faq';
import { blockAt, blocks, readCss, rulesOf, without } from '~/testing/css-blocks';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { FaqTickets } from './faq-tickets';
import { useFaqTickets } from './use-faq-tickets';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/'),
);

const SPRITE = '/story-objects.svg?v=0123abcd';
const ITEMS: readonly HomeFaqItem[] = [
  {
    id: 'question-need',
    question: 'What do I need?',
    answer: ['Your licence.', 'A phone number.'],
  },
  { id: 'question-deliver', question: 'Do you deliver?', answer: ['Yes, to your hotel.'] },
  { id: 'question-longer', question: 'Can I keep it longer?', answer: ['Yes, write to us.'] },
];

/** The frame as the home story builds it: words on the server, the view on the client. */
function Frame({ items }: { items: readonly HomeFaqItem[] }) {
  const props = useFaqTickets(items);
  return props && <FaqTickets {...props} spriteUrl={SPRITE} />;
}

const show = (items: readonly HomeFaqItem[] = ITEMS, locale: Locale = 'en') =>
  renderWithIntl(<Frame items={items} />, { locale });

describe('FaqTickets', () => {
  it('is a section named by its title', () => {
    show();
    const section = screen.getByRole('region', { name: 'Good to know before you ride.' });
    expect(within(section).getByRole('heading', { level: 2 })).toBeInTheDocument();
  });

  it('one ticket per question, the first open', () => {
    const { container } = show();
    const tickets = [...container.querySelectorAll('details')];
    expect(tickets.map((ticket) => ticket.open)).toEqual([true, false, false]);
    expect(tickets.map((ticket) => ticket.querySelector('summary')?.textContent)).toEqual(
      ITEMS.map(({ question }) => question),
    );
    expect(
      tickets.map((ticket) => [...ticket.querySelectorAll('p')].map((p) => p.textContent)),
    ).toEqual(ITEMS.map(({ answer }) => answer));
  });

  it('opens each ticket on its own, the others stay as they are', async () => {
    const { container, user } = show();
    const tickets = [...container.querySelectorAll('details')];
    // No exclusive group: a reader may compare two answers.
    expect(tickets.map((ticket) => ticket.getAttribute('name'))).toEqual([null, null, null]);
    await user.click(screen.getByRole('heading', { name: 'Do you deliver?' }));
    expect(tickets.map((ticket) => ticket.open)).toEqual([true, true, false]);
  });

  it('questions are h3 in their summary', () => {
    show();
    const questions = screen.getAllByRole('heading', { level: 3 });
    expect(questions.map((question) => question.textContent)).toEqual(
      ITEMS.map(({ question }) => question),
    );
    for (const question of questions) expect(question.parentElement?.tagName).toBe('SUMMARY');
  });

  it("the stub's button and tear line are for the eye only", () => {
    const { container } = show();
    for (const summary of container.querySelectorAll('summary')) {
      const [heading, ...drawn] = summary.children;
      expect(heading?.tagName).toBe('H3');
      expect(drawn.length).toBeGreaterThan(0);
      for (const part of drawn) expect(part).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('links to all questions', () => {
    const { container } = show();
    const link = screen.getByRole('link', { name: 'All questions' });
    expect(link).toHaveAttribute('href', '/faq');
    expect(container.querySelector(`a use[href="${SPRITE}#arrow"]`)).toBeInTheDocument();
  });

  it('null without items', () => {
    const { container } = show([]);
    expect(container).toBeEmptyDOMElement();
  });

  it.each(locales)('has its words in %s', (locale) => {
    show(ITEMS, locale);
    const words = MESSAGES[locale].story.faq;
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(words.title);
    expect(screen.getByRole('link').textContent).toBe(words.allQuestions);
  });
});

describe('the ticket styles', () => {
  const css = readCss(join(import.meta.dirname, 'faq-tickets.module.css'));
  const MOTION = '@media (prefers-reduced-motion: no-preference)';
  const still = without(css, MOTION);
  const motion = blocks(css, MOTION).join('\n');
  const SLIDE = '@supports (interpolate-size: allow-keywords)';

  it('the opening motion sits inside the motion query', () => {
    expect(still).not.toMatch(/transition|animation|interpolate-size|details-content/);
    // The answer slides only where the browser can animate to its own height.
    expect(without(motion, SLIDE)).not.toMatch(/details-content/);
    const slide = blocks(motion, SLIDE).join('\n');
    expect(slide).toMatch(/interpolate-size:\s*allow-keywords;/);
    expect(rulesOf(slide.slice(SLIDE.length + 2), '.ticket::details-content')).toMatch(
      /block-size:\s*0;[^}]*transition:[^;]*content-visibility[^;]*allow-discrete/,
    );
    // The button turns, its parts fade: nothing else moves.
    const moved = [...without(motion, SLIDE).matchAll(/transition:([^;]*);/g)].flatMap(
      ([, value = '']) => value.split(',').map((one) => one.trim().split(/\s/)[0]),
    );
    expect(new Set(moved)).toEqual(new Set(['transform', 'opacity']));
  });

  it('keeps the plus, the minus and their ring in forced colours, which drop backgrounds and shadows', () => {
    const FORCED = '@media (forced-colors: active)';
    const [forced = ''] = blocks(still, FORCED);
    const rules = blockAt(forced, 0);
    // The system's text colour, on the closed ticket's bars and on the open one's.
    expect(rules).toMatch(/\.bar,\s*\.ticket\[open\] \.bar\s*\{\s*background:\s*CanvasText;/);
    expect(rulesOf(rules, '.button')).toMatch(
      /border:\s*var\(--story-size-ticket-line\) solid CanvasText;/,
    );
  });

  it('keeps its room before it renders, as a frame without ring text does', () => {
    expect(rulesOf(still, '.frame')).toMatch(/content-visibility:\s*auto/);
    expect(rulesOf(still, '.frame')).toMatch(
      /contain-intrinsic-block-size:\s*auto var\(--story-size-faq-placeholder\)/,
    );
  });

  it("draws the focus ring inside the ticket, whose mask would cut it off, past the notches' depth", () => {
    const tokens = readCss(join(import.meta.dirname, '../home-story/story-tokens.module.css'));
    const em = (name: string) =>
      Number(new RegExp(`--story-${name}:\\s*(-?[\\d.]+)em;`).exec(tokens)?.[1]);
    expect(rulesOf(still, '.summary:focus-visible')).toMatch(
      /outline-offset:\s*var\(--story-space-ticket-focus\);/,
    );
    expect(-em('space-ticket-focus')).toBeGreaterThan(em('size-ticket-notch-edge'));
    expect(rulesOf(still, '.summary')).not.toMatch(/outline/);
  });

  it('the summary is at least 44 px high, whatever the question', () => {
    const tokens = readCss(join(import.meta.dirname, '../home-story/story-tokens.module.css'));
    const number = (name: string, unit: string) =>
      Number(new RegExp(`--story-${name}:\\s*([\\d.]+)${unit};`).exec(tokens)?.[1]);
    expect(rulesOf(still, '.summary')).toMatch(/min-block-size:\s*var\(--story-size-ticket\);/);
    expect(number('text-ticket', 'rem') * 16 * number('size-ticket', 'em')).toBeGreaterThan(44);
  });
});
