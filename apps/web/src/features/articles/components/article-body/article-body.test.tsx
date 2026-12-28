import type {
  ArticleBody as ArticleBodyContent,
  ArticleMark,
} from '@motorent/contracts/article-body';
import { WEEKDAYS } from '@motorent/contracts/settings';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ArticleBody, type ArticleBodyProps } from './article-body';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides/x'),
);

const text = (value: string, marks?: ArticleMark[]) => ({
  type: 'text' as const,
  text: value,
  ...(marks && { marks }),
});

const PHOTOS: ArticleBodyProps['photos'] = {
  sized: { src: '/photos/articles/a1/sized.jpg', width: 1600, height: 900 },
  unsized: { src: '/photos/articles/a1/unsized.jpg', width: null, height: null },
};

function render(content: ArticleBodyContent['content'], props: Partial<ArticleBodyProps> = {}) {
  return renderWithIntl(
    <ArticleBody
      body={{ type: 'doc', content }}
      photos={PHOTOS}
      shopValues={{}}
      locale="en"
      {...props}
    />,
  );
}

describe('ArticleBody', () => {
  it('draws no heading that has nothing to show', () => {
    render([
      { type: 'heading', attrs: { level: 2 }, content: [text('   ')] },
      { type: 'heading', attrs: { level: 3 } },
      { type: 'heading', attrs: { level: 2 }, content: [text('Roads')] },
    ]);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2, name: 'Roads' })).toBeInTheDocument();
  });

  it('renders paragraphs, both heading levels and lists', () => {
    const { container } = render([
      { type: 'paragraph', content: [text('Plain words.')] },
      { type: 'heading', attrs: { level: 2 }, content: [text('Roads')] },
      { type: 'heading', attrs: { level: 3 }, content: [text('Coast road')] },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [
              { type: 'paragraph', content: [text('First')] },
              {
                type: 'orderedList',
                attrs: { start: 3 },
                content: [
                  { type: 'listItem', content: [{ type: 'paragraph', content: [text('Nested')] }] },
                ],
              },
            ],
          },
        ],
      },
    ]);
    expect(screen.getByText('Plain words.').tagName).toBe('P');
    expect(screen.getByRole('heading', { level: 2, name: 'Roads' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Coast road' })).toBeInTheDocument();
    const bullets = container.querySelector('ul')!;
    expect(bullets.tagName).toBe('UL');
    const nested = within(bullets).getAllByRole('list')[0]!;
    expect(nested.tagName).toBe('OL');
    expect(nested).toHaveAttribute('start', '3');
    expect(within(nested).getByText('Nested')).toBeInTheDocument();
  });

  it('renders bold, italic, a line break and links, never raw HTML', () => {
    const { container } = render([
      {
        type: 'paragraph',
        content: [
          text('bold', [{ type: 'bold' }]),
          text(' '),
          text('both', [{ type: 'bold' }, { type: 'italic' }]),
          { type: 'hardBreak' },
          text('slanted', [{ type: 'italic' }]),
        ],
      },
    ]);
    expect(screen.getByText('bold').tagName).toBe('STRONG');
    expect(screen.getByText('both').closest('strong')).not.toBeNull();
    expect(screen.getByText('both').closest('em')).not.toBeNull();
    expect(screen.getByText('slanted').tagName).toBe('EM');
    expect(container.querySelector('br')).not.toBeNull();
  });

  it('renders text as text: a script in the words is shown, not run', () => {
    const { container } = render([
      { type: 'paragraph', content: [text('<script>alert(1)</script> & <b>x</b>')] },
    ]);
    expect(screen.getByText('<script>alert(1)</script> & <b>x</b>')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
  });

  it('links inside the site through the language-aware link, others as plain links', () => {
    render([
      {
        type: 'paragraph',
        content: [
          text('bikes', [{ type: 'link', attrs: { href: '/bikes' } }]),
          text('already', [{ type: 'link', attrs: { href: '/ko/prices' } }]),
          text('outside', [{ type: 'link', attrs: { href: 'https://example.com/a' } }]),
          text('mail', [{ type: 'link', attrs: { href: 'mailto:hi@example.com' } }]),
          text('call', [{ type: 'link', attrs: { href: 'tel:+84905000111' } }]),
        ],
      },
    ]);
    expect(screen.getByRole('link', { name: 'bikes' })).toHaveAttribute('href', '/bikes');
    expect(screen.getByRole('link', { name: 'bikes' })).not.toHaveAttribute('rel');
    expect(screen.getByRole('link', { name: 'already' })).toHaveAttribute('href', '/ko/prices');
    expect(screen.getByRole('link', { name: 'outside' })).toHaveAttribute('rel', 'noopener');
    expect(screen.getByRole('link', { name: 'mail' })).not.toHaveAttribute('rel');
    expect(screen.getByRole('link', { name: 'call' })).not.toHaveAttribute('rel');
  });

  it('renders a callout as a note with its tone, and an image inside it as a figure', () => {
    render([
      {
        type: 'callout',
        attrs: { tone: 'warning' },
        content: [
          { type: 'paragraph', content: [text('Wear a helmet.')] },
          { type: 'image', attrs: { photoId: 'sized', alt: 'A helmet', caption: 'Required' } },
        ],
      },
    ]);
    const note = screen.getByRole('note');
    expect(note.tagName).toBe('ASIDE');
    expect(note).toHaveAttribute('data-tone', 'warning');
    expect(within(note).getByText('Warning')).toBeInTheDocument();
    expect(within(note).getByText('Wear a helmet.')).toBeInTheDocument();
    const figure = within(note).getByRole('figure');
    expect(within(figure).getByRole('img', { name: 'A helmet' })).toBeInTheDocument();
    expect(within(figure).getByText('Required').tagName).toBe('FIGCAPTION');
  });

  it('draws a photo at its own size, and in a 3:2 frame when its size is unknown', () => {
    render([
      { type: 'image', attrs: { photoId: 'sized', alt: 'Sized', caption: '' } },
      { type: 'image', attrs: { photoId: 'unsized', alt: 'Unsized', caption: '' } },
    ]);
    const sized = screen.getByRole('img', { name: 'Sized' });
    expect(sized).toHaveAttribute('width', '1600');
    expect(sized).toHaveAttribute('height', '900');
    expect(sized).toHaveAttribute('sizes');
    expect(sized.closest('figure')?.querySelector('figcaption')).toBeNull();
    const unsized = screen.getByRole('img', { name: 'Unsized' });
    expect(unsized).toHaveAttribute('data-nimg', 'fill');
    expect(sized).toHaveAttribute('data-nimg', '1');
  });

  it('loads only the first photo at once', () => {
    render([
      { type: 'image', attrs: { photoId: 'sized', alt: 'First', caption: '' } },
      { type: 'image', attrs: { photoId: 'unsized', alt: 'Second', caption: '' } },
    ]);
    const first = screen.getByRole('img', { name: 'First' });
    expect(first).toHaveAttribute('loading', 'eager');
    expect(first).toHaveAttribute('fetchpriority', 'high');
    const second = screen.getByRole('img', { name: 'Second' });
    expect(second).toHaveAttribute('loading', 'lazy');
    expect(second).not.toHaveAttribute('fetchpriority');
  });

  it('draws nothing for a photo the article no longer has', () => {
    const { container } = render([
      { type: 'image', attrs: { photoId: 'gone', alt: 'Gone', caption: 'Caption of gone' } },
      { type: 'paragraph', content: [text('After')] },
    ]);
    expect(container.querySelector('figure')).toBeNull();
    expect(screen.queryByText('Caption of gone')).not.toBeInTheDocument();
    expect(screen.getByText('After')).toBeInTheDocument();
  });

  it('labels each callout tone in words, in the language of the page', () => {
    renderWithIntl(
      <ArticleBody
        body={{
          type: 'doc',
          content: [
            {
              type: 'callout',
              attrs: { tone: 'info' },
              content: [{ type: 'paragraph', content: [text('x')] }],
            },
          ],
        }}
        photos={{}}
        shopValues={{}}
        locale="vi"
      />,
      { locale: 'vi' },
    );
    expect(within(screen.getByRole('note')).getByText('Lưu ý')).toBeInTheDocument();
  });

  it('puts the numbers of the shop in the sentence, and a dash for one that is gone', () => {
    render(
      [
        {
          type: 'paragraph',
          content: [
            text('A day costs '),
            { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } },
            text(', delivery is free within '),
            { type: 'shopValue', attrs: { key: 'DELIVERY_FREE_DISTANCE', modelId: null } },
            text(', the deposit is '),
            { type: 'shopValue', attrs: { key: 'MODEL_DEPOSIT', modelId: 'm2' } },
            text(', we open '),
            { type: 'shopValue', attrs: { key: 'OPENING_HOURS', modelId: null } },
          ],
        },
      ],
      {
        shopValues: {
          'MODEL_DAY:m1': { type: 'VND', amount: 150_000 },
          DELIVERY_FREE_DISTANCE: { type: 'DISTANCE', meters: 2_000 },
          'MODEL_DEPOSIT:m2': null,
          OPENING_HOURS: {
            type: 'OPENING_HOURS',
            hours: WEEKDAYS.map((day) => ({
              day,
              closed: day === 'SUN',
              opensAt: '07:30',
              closesAt: '21:00',
            })),
          },
        },
      },
    );
    const paragraph = screen.getByText(/A day costs/);
    const written = (paragraph.textContent ?? '').replace(/[\u00a0\u202f\u2009]/g, ' ');
    expect(written).toBe(
      'A day costs 150.000 ₫, delivery is free within 2 km, the deposit is —, we open ' +
        'Monday–Saturday 7:30 AM – 9:00 PM and Sunday Closed',
    );
  });

  it('shows a number the api did not send as a dash', () => {
    render([
      {
        type: 'paragraph',
        content: [{ type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm9' } }],
      },
    ]);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('loads no image at once when it is told not to prioritize the first', () => {
    const content: ArticleBodyContent['content'] = [
      { type: 'image', attrs: { photoId: 'sized', alt: 'One', caption: '' } },
      { type: 'image', attrs: { photoId: 'unsized', alt: 'Two', caption: '' } },
    ];
    const { unmount } = render(content);
    expect(screen.getByRole('img', { name: 'One' })).toHaveAttribute('fetchpriority', 'high');
    unmount();
    render(content, { prioritizeFirstImage: false });
    for (const name of ['One', 'Two']) {
      const image = screen.getByRole('img', { name });
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).not.toHaveAttribute('fetchpriority');
    }
  });

  it('prioritizes the cover of a video that comes first; the image after it stays lazy', () => {
    const { container } = render([
      {
        type: 'video',
        attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title: 'Hai Van Pass' },
      },
      { type: 'image', attrs: { photoId: 'sized', alt: 'After', caption: '' } },
    ]);
    expect(screen.getByRole('link', { name: 'Play the video: Hai Van Pass' })).toBeInTheDocument();
    expect(container.querySelector('a img')).toHaveAttribute('fetchpriority', 'high');
    expect(screen.getByRole('img', { name: 'After' })).toHaveAttribute('loading', 'lazy');
    expect(screen.getByRole('img', { name: 'After' })).not.toHaveAttribute('fetchpriority');
  });

  it("draws the chat buttons only when it is given the shop's chat", () => {
    const content: ArticleBodyContent['content'] = [{ type: 'chatButtons' }];
    const { unmount } = render(content);
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    unmount();
    render(content, {
      chatSite: siteFixture({ chatChannels: [{ app: 'WHATSAPP', handle: '84905000111' }] }),
    });
    expect(screen.getByRole('group', { name: 'Chat with the shop' })).toBeInTheDocument();
  });

  it('draws a map block as a figure named by the place', () => {
    const { container } = render([
      { type: 'map', attrs: { lat: 16.0544, lng: 108.2022, zoom: 14, label: 'Dragon Bridge' } },
    ]);
    expect(container.querySelector('figure')).toHaveTextContent('Dragon Bridge');
    expect(screen.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=16.0544,108.2022',
    );
  });
});
