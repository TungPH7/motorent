import type { ArticleBlock } from '@motorent/contracts/article-body';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { faqSections } from '~/lib/articles/faq-sections';
import { articleFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { FaqPage, type FaqPageProps } from './faq-page';
import { FAQ_OPEN_LIMIT } from './use-faq-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/faq'),
);

const words = (text: string) => ({ type: 'text' as const, text });
const para = (text: string): ArticleBlock => ({ type: 'paragraph', content: [words(text)] });
const heading = (level: 2 | 3, text: string): ArticleBlock => ({
  type: 'heading',
  attrs: { level },
  content: [words(text)],
});
const group = (text: string) => heading(2, text);
const ask = (text: string, ...answer: ArticleBlock[]) => [
  heading(3, text),
  ...(answer.length > 0 ? answer : [para(`${text} Yes.`)]),
];
const numbered = (count: number) =>
  Array.from({ length: count }, (_, index) => ask(`Question ${index + 1}?`)).flat();

const SHORT = [
  para('Welcome.'),
  group('Before you rent'),
  para('Read this first.'),
  ...ask('What do I need?'),
  group('On the road'),
  ...ask('Can I keep the bike?', para('Ask us.'), para('Early.')),
  ...ask('What if it breaks down?'),
];

function show(
  content: ArticleBlock[],
  {
    locale = 'en',
    article: overrides,
    ...props
  }: Partial<Omit<FaqPageProps, 'article'>> & { article?: Partial<PublicArticle> } = {},
) {
  const article = articleFixture({
    kind: 'PAGE',
    page: 'FAQ',
    slug: '',
    title: 'Motorbike rental: FAQ',
    description: 'Short answers.',
    publishedAt: '2026-12-28T09:00:00.000Z',
    body: { type: 'doc', content },
    ...overrides,
  });
  return renderWithIntl(
    <FaqPage
      article={article}
      sections={faqSections(article.body, () => '')}
      photos={{}}
      stamps={[]}
      contact={null}
      site={siteFixture()}
      shopName="Tiệm Thử"
      locale={locale}
      {...props}
    />,
    { locale },
  );
}
const outline = () =>
  screen.getAllByRole('heading').map((node) => `${node.tagName} ${node.textContent}`);

describe('FaqPage', () => {
  it('has one h1, the groups as h2 and their questions as h3', () => {
    show(SHORT);
    expect(outline()).toEqual([
      'H1 Questions, answered',
      'H2 Before you rent',
      'H3 What do I need?',
      'H2 On the road',
      'H3 Can I keep the bike?',
      'H3 What if it breaks down?',
    ]);
    for (const text of ['Motorbike rental: FAQ', 'Short answers.', 'Welcome.', 'Read this first.'])
      expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('holds the room of the words a guest may see first: the introductions and the first answer', () => {
    const { container } = show([
      para('Welcome.'),
      group('Before you rent'),
      para('Read this first.'),
      ...ask('What do I need?', {
        type: 'paragraph',
        content: [words('A licence.'), { type: 'hardBreak' }, words('And a passport.')],
      }),
      ...ask('Can I keep the bike?'),
    ]);
    const held = [...container.querySelectorAll('p [data-words]')].map((node) =>
      node.getAttribute('data-words'),
    );
    expect(held).toEqual([
      'Motorbike rental: FAQ',
      'Short answers.',
      'Welcome.',
      'Read this first.',
      'A licence.\nAnd a passport.',
    ]);
  });

  it('lists every question under its group at the top, each link to its letter', () => {
    const { container } = show(SHORT);
    const nav = screen.getByRole('navigation', { name: 'All questions' });
    const lists = within(nav).getAllByRole('list');
    expect(lists.map((list) => list.getAttribute('aria-labelledby'))).not.toContain(null);
    expect(within(nav).getByRole('list', { name: 'On the road' }).children).toHaveLength(2);
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['What do I need?', '#question-what-do-i-need'],
      ['Can I keep the bike?', '#question-can-i-keep-the-bike'],
      ['What if it breaks down?', '#question-what-if-it-breaks-down'],
    ]);
    for (const link of links) {
      const id = link.getAttribute('href')?.slice(1) ?? '';
      expect(
        within(container.querySelector(`[id="${id}"]`) as HTMLElement).getByRole('heading'),
      ).toHaveTextContent(link.textContent ?? '');
    }
  });

  it('shows the questions of an old FAQ as h2, in one plain list, without an empty title', () => {
    show([heading(2, 'Q1'), para('A1'), heading(2, 'Q2'), para('A2')]);
    expect(outline()).toEqual(['H1 Questions, answered', 'H2 Q1', 'H2 Q2']);
    const nav = screen.getByRole('navigation', { name: 'All questions' });
    expect(within(nav).getAllByRole('list')).toHaveLength(1);
    expect(within(nav).getAllByRole('link')).toHaveLength(2);
  });

  it(`leaves every letter open up to ${FAQ_OPEN_LIMIT} questions`, () => {
    const { container } = show([group('All'), ...numbered(FAQ_OPEN_LIMIT)]);
    expect(FAQ_OPEN_LIMIT).toBe(10);
    expect(container.querySelector('details')).toBeNull();
    expect(screen.getAllByText(/Yes\.$/)).toHaveLength(10);
  });

  it('folds the letters of a longer FAQ, the first one open, their answers in the page', () => {
    const { container } = show([group('All'), ...numbered(11), group('Rest'), ...ask('Last?')]);
    const letters = [...container.querySelectorAll('details')];
    expect(letters).toHaveLength(12);
    expect(letters.map((letter) => letter.open)).toEqual([
      true,
      ...Array.from({ length: 11 }, () => false),
    ]);
    // A guest may keep several open: a shared name would shut the others.
    expect(letters.every((letter) => !letter.hasAttribute('name'))).toBe(true);
    expect(letters[11]).toHaveTextContent('Last? Yes.');
    expect(
      within(letters[1] as HTMLElement).getByRole('heading', { level: 3 }).parentElement,
    ).toHaveProperty('tagName', 'SUMMARY');
    const nav = screen.getByRole('navigation', { name: 'All questions' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['All', '#topic-all'],
      ['Rest', '#topic-rest'],
    ]);
    expect(container.querySelector('#topic-rest')).toHaveTextContent('Rest');
  });

  it('links to the questions themselves where a long FAQ has them outside a group', () => {
    show([heading(2, 'Lone?'), para('Yes.'), group('All'), ...numbered(10)]);
    const nav = screen.getByRole('navigation', { name: 'All questions' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Lone?', 'All']);
  });

  it('has no list and no letters without a question', () => {
    show([para('Soon.')]);
    expect(screen.getByText('Soon.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(outline()).toEqual(['H1 Questions, answered']);
  });

  it('postmarks each letter with the day of the last update, for the eye only', () => {
    const { container } = show(SHORT);
    // It is drawn once, and each letter shows that drawing: a mark of its own on every letter would
    // be most of the page's elements.
    const drawings = container.querySelectorAll('symbol');
    expect(drawings).toHaveLength(1);
    expect(drawings[0]).toHaveTextContent('DA NANG28 122026');
    const marks = [...container.querySelectorAll('[data-postmark]')];
    expect(marks).toHaveLength(3);
    for (const mark of marks) {
      expect(mark.querySelectorAll('*')).toHaveLength(1);
      expect(mark.querySelector('use')).toHaveAttribute('href', `#${drawings[0]?.id}`);
    }
    for (const drawn of [...marks, ...drawings]) {
      expect(drawn.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it('puts the pictures on the stamps in turn, and one colour without a picture', () => {
    const covers = ['/photos/articles/a/1.jpg', '/photos/articles/b/1.jpg'];
    const { container, unmount } = show(SHORT, {
      stamps: covers.map((src) => ({
        kind: 'guide' as const,
        photo: { src, width: 1600, height: 900 },
      })),
    });
    const images = [...container.querySelectorAll('[data-stamp] img')];
    expect(
      images.map((image) => /articles%2F(\w)/.exec(image.getAttribute('src') ?? '')?.[1]),
    ).toEqual(['a', 'b', 'a']);
    for (const image of images) {
      expect(image).toHaveAttribute('alt', '');
      expect(image).toHaveAttribute('sizes', '(min-width: 64rem) 12.6rem, 8.6rem');
    }
    unmount();
    const plain = show(SHORT).container.querySelectorAll('[data-stamp]');
    expect(plain).toHaveLength(3);
    expect(plain[0]?.querySelector('img')).toBeNull();
  });

  it('draws whatever an answer holds, a link alone as the way on', () => {
    show(
      [
        group('All'),
        ...ask(
          'What?',
          para('First.'),
          {
            type: 'bulletList',
            content: [{ type: 'listItem', content: [para('A point') as never] }],
          },
          { type: 'callout', attrs: { tone: 'warning' }, content: [para('Take care.') as never] },
          { type: 'image', attrs: { photoId: 'p1', alt: 'The shop', caption: 'Ours' } },
          {
            type: 'paragraph',
            content: [
              {
                ...words('See the prices'),
                marks: [{ type: 'link', attrs: { href: '/prices' } }],
              },
            ],
          },
          { type: 'chatButtons' },
        ),
      ],
      {
        photos: { p1: { src: '/photos/articles/a1/1.jpg', width: 1600, height: 900 } },
        site: siteFixture({ chatChannels: [{ app: 'WHATSAPP', handle: '84905000111' }] }),
      },
    );
    expect(screen.getByText('A point')).toBeInTheDocument();
    expect(screen.getByRole('note', { name: 'Warning' })).toHaveTextContent('Take care.');
    expect(screen.getByRole('img', { name: 'The shop' })).toHaveAttribute('loading', 'lazy');
    expect(screen.getByRole('link', { name: 'See the prices' }).parentElement).toHaveAttribute(
      'data-way',
    );
    expect(screen.getByRole('link', { name: 'WhatsApp' })).toBeInTheDocument();
  });

  it('is written in the language of the page', () => {
    const { container } = show(SHORT, { locale: 'ja' as Locale });
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('answered');
    expect(container.querySelector('symbol')).toHaveTextContent('ダナン202612 28');
  });
});
