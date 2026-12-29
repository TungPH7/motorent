import type { ArticleBlock } from '@motorent/contracts/article-body';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import {
  articleEntryFixture,
  articleFixture,
  bikeModelFixture,
  siteFixture,
} from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { GuidePage, type GuidePageProps } from './guide-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides/riding-in-da-nang'),
);

const COVER = { url: 'https://photos.test/public/articles/a1/1.jpg', width: 1600, height: 900 };
const PHOTO: ArticleBlock = {
  type: 'image',
  attrs: { photoId: 'p1', alt: 'A winding pass road', caption: 'The pass in December' },
};
const line = (text: string): ArticleBlock => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});
const heading = (text: string): ArticleBlock => ({
  type: 'heading',
  attrs: { level: 2 },
  content: [{ type: 'text', text }],
});
const doc = (...content: ArticleBlock[]) => ({ type: 'doc' as const, content });

function show(
  article: Partial<PublicArticle> = {},
  { locale = 'en', ...props }: Partial<GuidePageProps> & { locale?: Locale } = {},
) {
  return renderWithIntl(
    <GuidePage
      article={articleFixture({ topic: 'ROAD_TRIPS', readingMinutes: 3, ...article })}
      photos={{ p1: { src: '/photos/articles/a1/1.jpg', width: 1600, height: 900 } }}
      trail={[
        { name: 'Home', href: '/' },
        { name: 'Travel guides', href: '/guides' },
        { name: 'Road trips', href: '/guides/topics/road-trips' },
      ]}
      shopName="Tiệm Thử"
      hasAboutPage
      related={[]}
      models={[bikeModelFixture()]}
      boxes={{}}
      site={siteFixture()}
      locale={locale}
      writeValue={() => '—'}
      {...props}
    />,
    { locale },
  );
}
/** The line that says who wrote the guide and when. */
const byline = () => screen.getByText(/^Updated /).closest('p');

describe('GuidePage', () => {
  it('has the title as the one H1, what the guide is about, and the way back', () => {
    show({ body: doc(heading('A section'), line('Hi')) });
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(
      screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent),
    ).toEqual(['Riding in Da Nang']);
    expect(screen.getByText('What to know before you ride.')).toBeInTheDocument();
    expect(screen.getByText('Hi')).toBeInTheDocument();
    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' }))
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/', '/guides', '/guides/topics/road-trips']);
  });

  it('names the author, the shop, the last update and the time to read', () => {
    show({ authorName: 'Made-up Rider', firstPublishedAt: '2026-12-01T03:00:00.000Z' });
    expect(byline()).toHaveTextContent(
      /^By Made-up Rider, Tiệm ThửUpdated 10 December 2026 · 3 min read$/,
    );
    expect(screen.getByRole('link', { name: 'Made-up Rider' })).toHaveAttribute('href', '/about');
    const updated = screen.getByText(/^Updated /);
    expect(updated.tagName).toBe('TIME');
    expect(updated).toHaveAttribute('datetime', '2026-12-10T03:00:00.000Z');
  });

  it('links the author only when the page about the shop is on the web', () => {
    show({ authorName: 'Made-up Rider' }, { hasAboutPage: false });
    expect(screen.getByText('Made-up Rider')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Made-up Rider' })).not.toBeInTheDocument();
  });

  it('gives the shop’s name alone when no author is named', () => {
    show({ authorName: '', readingMinutes: null });
    expect(byline()).toHaveTextContent(/^By Tiệm ThửUpdated 10 December 2026$/);
  });

  it('writes the date in the language of the page, as the shop (Da Nang) sees the day', () => {
    show({ publishedAt: '2026-12-10T18:00:00.000Z' }, { locale: 'vi' });
    expect(screen.getByText(/^Cập nhật /)).toHaveTextContent('Cập nhật 11 tháng 12, 2026');
  });

  it('shows its cover first, once, with its words', () => {
    const { container } = show({
      cover: COVER,
      photos: { p1: COVER },
      body: doc(PHOTO, line('After it')),
    });
    const photo = screen.getByRole('img', { name: 'A winding pass road' });
    expect(container.querySelectorAll('img[src*="articles"]')).toHaveLength(1);
    expect(photo).toHaveAttribute('loading', 'eager');
    expect(photo).toHaveAttribute('fetchpriority', 'high');
    expect(photo).toHaveAttribute('sizes');
    expect(screen.getByText('The pass in December').tagName).toBe('FIGCAPTION');
    expect(container.querySelector('[data-cover]')).not.toBeNull();
  });

  it('shows its cover once, with its words, when text comes before it in the body', () => {
    const { container } = show({
      cover: COVER,
      photos: { p1: COVER },
      body: doc(line('Before it'), PHOTO),
    });
    expect(container.querySelectorAll('img[src*="articles"]')).toHaveLength(1);
    expect(screen.getAllByRole('img', { name: 'A winding pass road' })).toHaveLength(1);
    expect(screen.getAllByText('The pass in December')).toHaveLength(1);
  });

  it('prints the title on the topic’s colour without a cover, and leaves no empty frame', () => {
    const { container } = show({ topic: 'LICENCE_LAW' });
    expect(container.querySelector('[data-cover], [data-photo]')).toBeNull();
    const head = screen.getByRole('heading', { level: 1 }).closest('[data-topic]');
    expect(head).toHaveAttribute('data-topic', 'LICENCE_LAW');
    expect(screen.getByRole('main')).toHaveAttribute('data-tiles', 'red');
  });

  it('has no topic’s colour for a guide without a topic', () => {
    const { container } = show({ topic: null });
    expect(container.querySelector('[data-topic]')).toBeNull();
    expect(container.textContent).not.toMatch(/null|undefined/);
  });

  it('lists its sections from two on', () => {
    const { unmount } = show({ body: doc(heading('One'), line('a'), heading('Two')) });
    const contents = screen.getByRole('navigation', { name: 'In this guide' });
    for (const link of contents.querySelectorAll('a')) {
      const id = decodeURI(link.getAttribute('href') ?? '').slice(1);
      expect(document.getElementById(id)?.tagName).toBe('H2');
    }
    unmount();
    show({ body: doc(heading('One'), line('a')) });
    expect(screen.queryByRole('navigation', { name: 'In this guide' })).not.toBeInTheDocument();
  });

  it('has its advertisement and the guides to read next after the text', () => {
    show({}, { related: [articleEntryFixture({ id: 'b', slug: 'b', topic: 'ROAD_TRIPS' })] });
    const text = screen.getByText('Hi');
    const ad = screen.getByRole('region', { name: 'Need a bike for the ride?' });
    const more = screen.getByRole('region', { name: 'More road trips' });
    expect(text.compareDocumentPosition(ad)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(ad.compareDocumentPosition(more)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
