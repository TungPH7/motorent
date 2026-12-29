import type { ArticleBlock, ArticleInline } from '@motorent/contracts/article-body';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { headings } from '~/lib/articles/headings';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { GuideBody } from './guide-body';
import styles from './guide-body.module.css';
import road from './road-list.module.css';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides/x'),
);

const words = (text: string): ArticleInline => ({ type: 'text', text });
const bold = (text: string): ArticleInline => ({
  type: 'text',
  text,
  marks: [{ type: 'bold' }],
});
const line = (...content: ArticleInline[]) => ({ type: 'paragraph' as const, content });
const item = (...content: ReturnType<typeof line>[]) => ({ type: 'listItem' as const, content });
const heading = (text: string, level: 2 | 3): ArticleBlock => ({
  type: 'heading',
  attrs: { level },
  content: [words(text)],
});
const SITE = siteFixture({
  chatChannels: [
    { app: 'WHATSAPP', handle: '84905000111' },
    { app: 'MESSENGER', handle: 'tiemthu' },
  ],
});

function show(content: ArticleBlock[], locale: Locale = 'en') {
  const body = { type: 'doc' as const, content };
  return renderWithIntl(
    <GuideBody
      body={body}
      headings={headings(body, () => '—')}
      photos={{ p1: { src: '/photos/articles/a1/1.jpg', width: 1600, height: 900 } }}
      shopValues={{}}
      locale={locale}
      chatSite={SITE}
    />,
    { locale },
  );
}

describe('a numbered list of a guide', () => {
  const stops = (...items: ReturnType<typeof item>[]) =>
    show([{ type: 'orderedList', attrs: { start: 1 }, content: items }]);
  /** The name and the words of each stop. */
  const read = () =>
    screen.getAllByRole('listitem').map((stop) => {
      const name = stop.querySelector(`.${road.name ?? ''}`)?.textContent ?? null;
      return [name, (stop.textContent ?? '').slice(name?.length ?? 0).trim()];
    });

  it('is a road: the words in bold at the start of a stop are its name', () => {
    stops(
      item(line(bold('Dragon Bridge to the bay.'), words(' Cross the city.'))),
      item(line(bold('Nam O'), words(': cross the bridge.'))),
      item(line(bold('The '), bold('fork'), { type: 'hardBreak' }, words('Follow the signs.'))),
      item(line(bold('龙桥。'), words('穿过市区。'))),
    );
    expect(screen.getByRole('list')).toHaveClass(road.road ?? '');
    expect(read()).toEqual([
      ['Dragon Bridge to the bay', 'Cross the city.'],
      ['Nam O', 'cross the bridge.'],
      ['The fork', 'Follow the signs.'],
      ['龙桥', '穿过市区。'],
    ]);
    expect(document.querySelector('li br')).toBeNull();
  });

  it('keeps the dot that belongs to the name: of an abbreviation, or an ellipsis', () => {
    stops(
      item(line(bold('Nguyen Tat Thanh St.'), words(' Turn left.'))),
      item(line(bold('Leave at 6 a.m.:'), words(' it is cool.'))),
      item(line(bold('And then...'), words(' the sea.'))),
      item(line(bold('Nam O. '), words('Cross the bridge.'))),
    );
    expect(read().map(([name]) => name)).toEqual([
      'Nguyen Tat Thanh St.',
      'Leave at 6 a.m.',
      'And then...',
      'Nam O',
    ]);
  });

  it('reads a name with thousands of spaces in it at once', () => {
    const name = `A${' '.repeat(5000)}B`;
    const started = performance.now();
    stops(item(line(bold(name), words(' Go on.'))));
    expect(performance.now() - started).toBeLessThan(1000);
    expect(read()).toEqual([[name, 'Go on.']]);
  });

  it('has a stop without a name where nothing is bold at its start', () => {
    stops(item(line(words('Turn '), bold('left'), words('.'))), item(line(bold('Only a name'))));
    expect(read()).toEqual([
      [null, 'Turn left.'],
      ['Only a name', ''],
    ]);
    expect(screen.getByText('left').tagName).toBe('STRONG');
  });

  it('keeps the marks, the further lines and the lists of a stop', () => {
    show([
      {
        type: 'orderedList',
        content: [
          {
            type: 'listItem',
            content: [
              line({
                type: 'text',
                text: 'The top',
                marks: [{ type: 'bold' }, { type: 'link', attrs: { href: '/bikes' } }],
              }),
              line(words('Second line')),
              { type: 'orderedList', content: [item(line(words('Nested')))] },
            ],
          },
        ],
      },
    ]);
    expect(screen.getByRole('link', { name: 'The top' })).toHaveAttribute('href', '/bikes');
    expect(screen.getByText('Second line').tagName).toBe('P');
    // A list inside another is a plain one: one road, not a road in a road.
    const [outer, inner] = screen.getAllByRole('list');
    expect(outer).toHaveClass(road.road ?? '');
    expect(inner).not.toHaveClass(road.road ?? '');
  });

  it('counts from the number the shop gave', () => {
    const { container } = show([
      { type: 'orderedList', attrs: { start: 4 }, content: [item(line(words('Go on')))] },
    ]);
    const list = container.querySelector('ol');
    expect(list).toHaveAttribute('start', '4');
    expect(list?.style.getPropertyValue('--road-start')).toBe('4');
  });

  it('is a plain list inside a note', () => {
    show([
      {
        type: 'callout',
        attrs: { tone: 'info' },
        content: [{ type: 'orderedList', content: [item(line(words('One')))] }],
      },
    ]);
    expect(screen.getByRole('list')).not.toHaveClass(road.road ?? '');
  });
});

describe('the body of a guide', () => {
  it('prints a warning as a box named by its tone, without the word over it, as drawn', () => {
    show([
      { type: 'callout', attrs: { tone: 'warning' }, content: [line(words('Take care.'))] },
      { type: 'callout', attrs: { tone: 'info' }, content: [line(words('Good to know.'))] },
    ]);
    const warning = screen.getByRole('note', { name: 'Warning' });
    expect(warning).toHaveAttribute('data-tone', 'warning');
    expect(warning).toHaveTextContent(/^Take care\.$/);
    expect(screen.getByRole('note', { name: 'Note' })).toHaveTextContent(/^Good to know\.$/);
  });

  it('gives each section the id its place in the contents list links to', () => {
    show([heading('The route', 2), heading('Its stops', 3), heading('The route', 2)]);
    expect(screen.getAllByRole('heading').map(({ tagName, id }) => [tagName, id])).toEqual([
      ['H2', 'section-the-route'],
      ['H3', ''],
      ['H2', 'section-the-route-2'],
    ]);
  });

  it('skips no heading level: a small heading before the first large one is a level 2', () => {
    show([heading(' ', 2), heading('Early', 3), heading('Large', 2), heading('Small', 3)]);
    expect(
      screen.getAllByRole('heading').map(({ tagName, textContent }) => [tagName, textContent]),
    ).toEqual([
      ['H2', 'Early'],
      ['H2', 'Large'],
      ['H3', 'Small'],
    ]);
  });

  it('has the shop’s chat apps as buttons that say where they lead', () => {
    show([{ type: 'chatButtons' }]);
    const group = screen.getByRole('group', { name: 'Chat with the shop' });
    expect(
      within(group)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Chat on WhatsApp', 'Chat on Messenger']);
    expect(within(group).getAllByRole('link')[0]).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('fetches no photo at once: the cover above is first', () => {
    show([{ type: 'image', attrs: { photoId: 'p1', alt: 'A photo', caption: '' } }]);
    expect(screen.getByRole('img', { name: 'A photo' })).toHaveAttribute('loading', 'lazy');
  });

  it('draws every other block as the articles do, in its own dress', () => {
    const { container } = show([
      line(words('Words')),
      { type: 'bulletList', content: [item(line(words('A point')))] },
      { type: 'map', attrs: { lat: 16, lng: 108, zoom: 14, label: 'The gate' } },
    ]);
    expect(container.firstElementChild).toHaveClass(styles.body ?? '');
    expect(screen.getByText('A point')).toBeInTheDocument();
    const map = screen.getByRole('figure');
    expect(map).toHaveClass(styles.map ?? '');
    expect(within(map).getByRole('link', { name: 'Open in Google Maps' })).toBeInTheDocument();
  });
});
