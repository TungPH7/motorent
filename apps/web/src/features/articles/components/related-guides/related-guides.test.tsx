import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import print from '../paper/paper-type.module.css';
import { RelatedGuides } from './related-guides';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides/x'),
);

const guide = (slug: string, overrides: Partial<PublicArticleEntry> = {}) =>
  articleEntryFixture({
    id: slug,
    slug,
    title: `Guide ${slug}`,
    topic: 'ROAD_TRIPS',
    cover: { url: `https://photos.test/public/articles/${slug}/1.jpg`, width: 960, height: 540 },
    ...overrides,
  });
const show = (guides: PublicArticleEntry[], topic: PublicArticleEntry['topic'] = 'ROAD_TRIPS') =>
  renderWithIntl(<RelatedGuides topic={topic} guides={guides} locale="en" />);

describe('RelatedGuides', () => {
  it('leads to the guides under the name of the topic they share', () => {
    show([guide('a'), guide('b')]);
    const more = screen.getByRole('region', { name: 'More road trips' });
    expect(within(more).getByRole('heading', { level: 2 })).toHaveTextContent('More road trips');
    expect(
      within(more)
        .getAllByRole('heading', { level: 3 })
        .map((title) => [title.textContent, title.closest('a')?.getAttribute('href')]),
    ).toEqual([
      ['Guide a', '/guides/a'],
      ['Guide b', '/guides/b'],
    ]);
    for (const image of more.querySelectorAll('img')) {
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).toHaveAttribute('alt', '');
    }
  });

  it('promises no topic when one of them is about another, or the guide has none', () => {
    const { unmount } = show([guide('a'), guide('b', { topic: 'FOOD_OUT' })]);
    expect(screen.getByRole('region', { name: 'More travel guides' })).toBeInTheDocument();
    unmount();
    show([guide('a', { topic: null })], null);
    expect(screen.getByRole('region', { name: 'More travel guides' })).toBeInTheDocument();
  });

  it('has room for a finger round a title of one line', () => {
    show([guide('a', { cover: null })]);
    const link = screen.getByRole('heading', { level: 3 }).closest('a');
    expect(link).toHaveClass(print.hit ?? '');
  });

  it('has no frame for a guide without a photo, and is not there without guides', () => {
    const { container, unmount } = show([guide('a', { cover: null })]);
    expect(container.querySelector('[data-photo]')).toBeNull();
    unmount();
    expect(show([]).container).toBeEmptyDOMElement();
  });
});
