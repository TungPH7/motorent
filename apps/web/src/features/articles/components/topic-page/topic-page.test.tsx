import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import print from '../paper/paper-type.module.css';
import { TopicPage, type TopicPageProps } from './topic-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides/topics/road-trips'),
);

const guide = (slug: string, overrides: Partial<PublicArticleEntry> = {}) =>
  articleEntryFixture({
    id: slug,
    slug,
    title: `Guide ${slug}`,
    description: `About ${slug}.`,
    topic: 'ROAD_TRIPS',
    readingMinutes: 3,
    firstPublishedAt: '2026-12-28T03:00:00.000Z',
    cover: { url: `https://photos.test/public/articles/${slug}/1.jpg`, width: 960, height: 540 },
    ...overrides,
  });

function show(items: PublicArticleEntry[], props: Partial<TopicPageProps> = {}) {
  return renderWithIntl(
    <TopicPage
      topic="ROAD_TRIPS"
      list={{ guides: items, items, page: 1, pages: 1 }}
      locale="en"
      questions={[]}
      {...props}
    />,
  );
}

describe('a topic’s page', () => {
  it('has its name, its own introduction and the way back', () => {
    show([guide('a')]);
    expect(screen.getByRole('heading', { level: 1, name: 'Road trips' })).toBeInTheDocument();
    expect(screen.getByText(/^Half-day and one-day rides from Da Nang/)).toBeInTheDocument();
    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(
      within(trail)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['Home', '/'],
      ['Travel guides', '/guides'],
    ]);
  });

  it('lists its guides in order, one link each, those with a photo beside it', () => {
    const { container } = show([guide('a'), guide('b', { cover: null }), guide('c')]);
    const list = screen
      .getAllByRole('list')
      .find((one) => one.tagName === 'OL' && one.closest('nav') === null);
    if (!list) throw new Error('no list of guides');
    const items = within(list).getAllByRole('listitem');
    expect(items.map((item) => within(item).getByRole('link').getAttribute('href'))).toEqual([
      '/guides/a',
      '/guides/b',
      '/guides/c',
    ]);
    expect(
      items.map((item) => within(item).getByRole('heading', { level: 2 }).textContent),
    ).toEqual(['Guide a', 'Guide b', 'Guide c']);
    expect(items.map((item) => item.querySelectorAll('img, [data-photo] *').length > 0)).toEqual([
      true,
      false,
      true,
    ]);
    // One line of a phone's title is lower than a finger needs: the room round it counts too.
    for (const item of items) expect(within(item).getByRole('link')).toHaveClass(print.hit ?? '');
    // As drawn: the reading time stands with the photos.
    expect(items[0]).toHaveTextContent('28 December 2026 · 3 min read');
    expect(items[1]).toHaveTextContent('28 December 2026');
    expect(items[1]).not.toHaveTextContent('min read');
    const [first, last] = [...container.querySelectorAll('img')];
    expect(first).toHaveAttribute('loading', 'eager');
    expect(first).toHaveAttribute('fetchpriority', 'high');
    expect(last).toHaveAttribute('loading', 'lazy');
  });

  it('fetches the first photo at once, also where the first guide has none', () => {
    const { container } = show([guide('a', { cover: null }), guide('b'), guide('c')]);
    const [first, last] = [...container.querySelectorAll('img')];
    expect(first).toHaveAttribute('loading', 'eager');
    expect(first).toHaveAttribute('fetchpriority', 'high');
    expect(last).toHaveAttribute('loading', 'lazy');
  });

  it('leads to two answers of the FAQ, or none without a FAQ', () => {
    const questions = ['One', 'Two', 'Three'].map((word) => ({
      id: `question-${word.toLowerCase()}`,
      question: `${word}?`,
    }));
    show([guide('a')], { questions });
    const quick = screen.getByRole('region', { name: 'Quick answers' });
    expect(
      within(quick)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['One?', '/faq#question-one'],
      ['Two?', '/faq#question-two'],
    ]);
  });

  it('has neither quick answers nor more topics when there are none', () => {
    show([guide('a')]);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('leads to the other topics that have guides', () => {
    const items = [guide('a')];
    show(items, {
      list: {
        guides: [...items, guide('b', { topic: 'FOOD_OUT' }), guide('c', { topic: null })],
        items,
        page: 1,
        pages: 1,
      },
    });
    const more = screen.getByRole('region', { name: 'More topics' });
    expect(
      within(more)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([['Food and going out', '/guides/topics/food-and-going-out']]);
  });

  it('has pages of its own, and says which one it is after the first', () => {
    const items = [guide('a')];
    show(items, { list: { guides: items, items, page: 2, pages: 3 } });
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    expect(screen.queryByText(/^Half-day and one-day rides/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Older guides' })).toHaveAttribute(
      'href',
      '/guides/topics/road-trips/page/3',
    );
    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveAttribute(
      'href',
      '/guides/topics/road-trips',
    );
  });
});
