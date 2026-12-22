import type { ArticleBlock } from '@motorent/contracts/article-body';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { FaqBody } from './faq-body';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/faq'),
);

const para = (value: string): ArticleBlock => ({
  type: 'paragraph',
  content: [{ type: 'text', text: value }],
});
const sub = (value: string): ArticleBlock => ({
  type: 'heading',
  attrs: { level: 3 },
  content: [{ type: 'text', text: value }],
});

const ITEMS = [
  { question: 'Q1', answer: [para('A1'), sub('Detail')] },
  { question: 'Q2', answer: [] },
  { question: 'Q3', answer: [para('A3')] },
];

describe('FaqBody', () => {
  it('shows the intro, then a <details> for each question with its answer', () => {
    const { container } = renderWithIntl(
      <FaqBody intro={[para('Intro')]} items={ITEMS} photos={{}} shopValues={{}} locale="en" />,
    );
    expect(screen.getByText('Intro')).toBeInTheDocument();
    const details = container.querySelectorAll('details');
    expect(details).toHaveLength(3);
    expect(within(details[0] as HTMLElement).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Detail',
    );
    expect(within(details[0] as HTMLElement).getByText('A1')).toBeInTheDocument();
  });

  it('makes each question the one H2 of its summary, closed until it is opened', async () => {
    const { container, user } = renderWithIntl(
      <FaqBody intro={[]} items={ITEMS} photos={{}} shopValues={{}} locale="en" />,
    );
    const questions = screen.getAllByRole('heading', { level: 2 });
    expect(questions.map((heading) => heading.textContent)).toEqual(['Q1', 'Q2', 'Q3']);
    expect(questions.every((heading) => heading.parentElement?.tagName === 'SUMMARY')).toBe(true);
    const first = container.querySelector('details');
    expect(first).not.toHaveAttribute('open');
    await user.click(questions[0] as HTMLElement);
    expect(first).toHaveAttribute('open');
  });

  it("keeps an answer's image lazy, since the answer starts closed", () => {
    const image: ArticleBlock = {
      type: 'image',
      attrs: { photoId: 'pic', alt: 'Pic', caption: '' },
    };
    renderWithIntl(
      <FaqBody
        intro={[]}
        items={[{ question: 'Q1', answer: [image] }]}
        photos={{ pic: { src: '/photos/articles/a1/pic.jpg', width: 800, height: 600 } }}
        shopValues={{}}
        locale="en"
      />,
    );
    const rendered = screen.getByRole('img', { hidden: true, name: 'Pic' });
    expect(rendered).toHaveAttribute('loading', 'lazy');
    expect(rendered).not.toHaveAttribute('fetchpriority');
  });
});
