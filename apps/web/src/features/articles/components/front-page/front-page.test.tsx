import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import {
  articleEntryFixture,
  bikeModelFixture,
  modelPhotoFixture,
  siteFixture,
} from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { FrontPage, type FrontPageProps } from './front-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides'),
);

const guide = (slug: string, overrides: Partial<PublicArticleEntry> = {}) =>
  articleEntryFixture({
    id: slug,
    slug,
    title: `Guide ${slug}`,
    description: `About ${slug}.`,
    topic: 'ROAD_TRIPS',
    readingMinutes: 3,
    // 01:30 on the 28th in Da Nang, still the 27th in UTC.
    firstPublishedAt: '2026-12-27T18:30:00.000Z',
    publishedAt: '2026-12-27T18:30:00.000Z',
    cover: {
      url: `https://photos.test/public/articles/${slug}/1.jpg`,
      width: 960,
      height: 540,
    },
    ...overrides,
  });
const words = (slug: string, topic: PublicArticleEntry['topic']) =>
  guide(slug, { topic, cover: null });

const EVO = bikeModelFixture({
  slug: 'evo',
  name: 'VinFast Evo',
  photos: [modelPhotoFixture('https://photos.test/public/bike-models/evo/1.jpg')],
});

function show(
  items: PublicArticleEntry[],
  { locale = 'en', ...rest }: Partial<FrontPageProps> & { locale?: Locale } = {},
) {
  return renderWithIntl(
    <FrontPage
      list={{ guides: items, items, page: 1, pages: 1 }}
      locale={locale}
      site={siteFixture()}
      models={[EVO]}
      boxes={{}}
      {...rest}
    />,
    { locale },
  );
}
const headings = (level: number) =>
  screen.queryAllByRole('heading', { level }).map((heading) => heading.textContent);
const article = (title: string) => {
  const found = screen.getByRole('link', { name: title }).closest('article');
  if (!found) throw new Error(`${title} is in no article`);
  return found;
};

describe('the guides’ front page', () => {
  it('has the name of the paper, what it is about and its last update', () => {
    show([
      guide('a', { publishedAt: '2026-12-29T03:00:00.000Z' }),
      guide('b', { firstPublishedAt: '2026-12-28T03:00:00.000Z' }),
    ]);
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(headings(1)).toEqual(['Travel guides']);
    expect(screen.getByText(/^Tips for getting around Da Nang/)).toBeInTheDocument();
    expect(screen.getByText('Last update: 29 December 2026')).toBeInTheDocument();
  });

  it('links each guide once, by its title, with the day it was first published', () => {
    show([guide('a'), guide('b')]);
    expect(
      screen
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
        .filter((href) => /^\/guides\/(?!topics)/.test(href ?? '')),
    ).toEqual(['/guides/a', '/guides/b']);
    const first = article('Guide a');
    expect(within(first).getByText('28 December 2026').closest('time')).toHaveAttribute(
      'datetime',
      '2026-12-27T18:30:00.000Z',
    );
    expect(first).toHaveTextContent('About a.');
    expect(first).toHaveTextContent('3 min read');
    expect(within(first).getByRole('link', { name: 'Road trips' })).toHaveAttribute(
      'href',
      '/guides/topics/road-trips',
    );
  });

  it('fetches the photo of the lead at once and first, the others when they come near', () => {
    const { container } = show([guide('a'), guide('b'), guide('c'), guide('d')]);
    const [lead, ...others] = [...container.querySelectorAll('article img')];
    expect(lead).toHaveAttribute('src', expect.stringContaining('a%2F1.jpg'));
    expect(lead).toHaveAttribute('loading', 'eager');
    expect(lead).toHaveAttribute('fetchpriority', 'high');
    expect(others).toHaveLength(3);
    for (const image of others) {
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).not.toHaveAttribute('fetchpriority');
    }
    for (const image of [lead, ...others]) {
      expect(image).toHaveAttribute('alt', '');
      expect(image).toHaveAttribute('sizes', expect.stringMatching(/\(min-width: 64rem\)/));
    }
  });

  it('prints guides without a photo on a page of their topic’s colour', () => {
    const { container } = show([guide('a'), words('b', 'LICENCE_LAW'), words('c', 'LICENCE_LAW')]);
    const block = container.querySelector('[data-topic="LICENCE_LAW"]:has(article)');
    if (!(block instanceof HTMLElement)) throw new Error('no block');
    const name = within(block).getByRole('heading', { level: 2, name: 'Licence and law' });
    expect(within(name).getByRole('link')).toHaveAttribute(
      'href',
      '/guides/topics/licence-and-law',
    );
    expect(
      within(block)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['Guide b', 'Guide c']);
    expect(block.querySelector('img')).toBeNull();
  });

  it('marks the only guide of its colour, which fills its page as a poster', () => {
    const items = [guide('a'), words('b', 'LICENCE_LAW')];
    const { container, unmount } = show(items);
    expect(container.querySelector('[data-topic="LICENCE_LAW"][data-lone]')).toBeInTheDocument();
    unmount();
    const more = show([...items, words('c', 'LICENCE_LAW')]);
    expect(more.container.querySelector('[data-lone]')).toBeNull();
  });

  it('leaves out the topic of a guide that has none', () => {
    const { container } = show([guide('a', { topic: null }), words('b', null)]);
    expect(article('Guide a')).not.toHaveTextContent('Road trips');
    // Its guides are the page's own then, so no level is skipped.
    expect(headings(2)).toContain('Guide b');
    expect(container.textContent).not.toMatch(/null|undefined/);
  });

  it('has no frame for a lead without a photo, and no reading time it does not know', () => {
    const { container } = show([guide('a', { cover: null, readingMinutes: null })]);
    expect(container.querySelectorAll('article img, article [data-photo]')).toHaveLength(0);
    expect(article('Guide a')).not.toHaveTextContent('read');
  });

  it('has a bar of topics from two topics on, each with its number of guides', () => {
    const items = [guide('a'), guide('b'), words('c', 'FOOD_OUT')];
    show(items);
    const bar = screen.getByRole('navigation', { name: 'Topics' });
    expect(
      within(bar)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['Road trips 2', '/guides/topics/road-trips'],
      ['Food and going out 1', '/guides/topics/food-and-going-out'],
    ]);
  });

  it('has neither topics nor pages with a few guides of one topic, as today', () => {
    show([guide('a'), guide('b'), guide('c')]);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('says on a later page which one it is, and counts the topics of every guide', () => {
    const later = guide('m', { topic: 'FOOD_OUT' });
    show([later], { list: { guides: [guide('a'), later], items: [later], page: 2, pages: 2 } });
    expect(headings(1)).toEqual(['Travel guides']);
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.queryByText(/^Tips for getting around/)).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Topics' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Pages' })).toBeInTheDocument();
  });

  it('parks the shop’s first bike on the wide page about renting, for the eye only', () => {
    const items = [guide('a'), words('b', 'LICENCE_LAW'), words('c', 'RENTING_RIDING')];
    const src = '/photos/bike-models/evo/1.jpg';
    const box = { width: 10, height: 10, left: 1, top: 1, boxWidth: 8, boxHeight: 8 };
    const cut = {
      ...EVO,
      photos: [
        {
          ...modelPhotoFixture('https://photos.test/public/bike-models/evo/1.jpg'),
          depthUrl: 'https://photos.test/public/bike-models/evo/1.depth-1.png',
        },
      ],
    };
    const parked = (container: HTMLElement) =>
      container.querySelectorAll('[data-topic="RENTING_RIDING"] img');
    const view = show(items, { models: [cut], boxes: { [src]: box } });
    expect(parked(view.container)).toHaveLength(1);
    expect(parked(view.container)[0]).toHaveAttribute('alt', '');
    view.unmount();
    // A photo that is not cut out would show its studio.
    expect(parked(show(items).container)).toHaveLength(0);
  });

  it('marks a long title, which is set smaller', () => {
    show([guide('a', { title: 'A long title. '.repeat(7).trim() }), guide('b')]);
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.getAttribute('data-length')),
    ).toEqual(['long', null, null]);
  });
});
