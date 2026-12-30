import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { GuideTopic } from '@motorent/contracts/articles';
import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { GUIDES_PER_PAGE } from '~/lib/articles/guide-pages';
import { apiUrl, articleEntryFixture, siteFixture } from '~/testing/msw/public-api';
import { server } from '~/testing/msw/server';
import { renderWithIntl } from '~/testing/render';
import FrontRoute, { generateMetadata as frontMetadata } from './page';
import PageRoute, { generateMetadata as pageMetadata } from './page/[page]/page';
import TopicRoute, { generateMetadata as topicMetadata } from './topics/[topic]/page';
import TopicPageRoute, {
  generateMetadata as topicPageMetadata,
} from './topics/[topic]/page/[page]/page';

vi.mock('next/headers', () => ({ draftMode: () => Promise.resolve({ isEnabled: false }) }));
vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides'),
);
vi.mock('~/features/chat/components/chat-dock/site-chat-dock', () => ({
  SiteChatDock: () => null,
}));

const guides = (locale: Locale, topic: GuideTopic, count: number): PublicArticleEntry[] =>
  Array.from({ length: count }, (_, index) =>
    articleEntryFixture({
      id: `${locale}-${topic}-${index}`,
      locale,
      topic,
      slug: `${topic.toLowerCase()}-${index}`,
      title: `${topic} ${index}`,
    }),
  );
/** English: two pages of road trips and a law guide. Vietnamese: one road trip. */
const ENTRIES = [
  ...guides('en', 'ROAD_TRIPS', GUIDES_PER_PAGE + 1),
  ...guides('en', 'LICENCE_LAW', 1),
  ...guides('vi', 'ROAD_TRIPS', 1),
];

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  server.use(
    http.get(apiUrl('/articles'), () => HttpResponse.json({ data: ENTRIES })),
    http.get(apiUrl('/site'), () => HttpResponse.json(siteFixture())),
    http.get(apiUrl('/bike-models'), () => HttpResponse.json({ data: [] })),
  );
});

const params = <T extends object>(values: T) => ({
  params: Promise.resolve({ locale: 'en', ...values }),
});
const NOT_FOUND = /NEXT_HTTP_ERROR_FALLBACK;404/;
/** Next's own redirect error carries the address and the status. */
const movedTo = (path: string) =>
  expect.objectContaining({ digest: `NEXT_REDIRECT;replace;${path};308;` }) as unknown;

describe('/guides and its pages', () => {
  it('show the paper at /guides, twelve guides a page', async () => {
    renderWithIntl(await FrontRoute(params({})));
    expect(screen.getByRole('heading', { level: 1, name: 'Travel guides' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(GUIDES_PER_PAGE);
  });

  it('show the rest at /guides/page/2', async () => {
    renderWithIntl(await PageRoute(params({ page: '2' })));
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  });

  it('send /guides/page/1 to /guides for good', async () => {
    await expect(PageRoute(params({ page: '1' }))).rejects.toEqual(movedTo('/en/guides'));
    expect(await pageMetadata(params({ page: '1' }))).toEqual({});
  });

  it.each(['3', '0', '02', '1.5', 'x', '99999999999999999999'])(
    'have no page "%s"',
    async (page) => {
      await expect(PageRoute(params({ page }))).rejects.toThrow(NOT_FOUND);
      expect(await pageMetadata(params({ page }))).toEqual({});
    },
  );

  it('have no page at all in a language without guides', async () => {
    await expect(FrontRoute(params({ locale: 'ko' }))).rejects.toThrow(NOT_FOUND);
    await expect(PageRoute(params({ locale: 'ko', page: '1' }))).rejects.toThrow(NOT_FOUND);
  });

  it('name themselves and the languages that have that very page', async () => {
    const metadata = await pageMetadata(params({ page: '2' }));
    expect(metadata.title).toBe('Travel guides, page 2');
    const first = await frontMetadata(params({}));
    expect(metadata.description).toBe(`Page 2 of 2. ${first.description}`);
    expect(metadata.alternates).toEqual({
      canonical: 'https://site.test/en/guides/page/2',
      languages: {
        en: 'https://site.test/en/guides/page/2',
        'x-default': 'https://site.test/en/guides/page/2',
      },
    });
    expect(metadata.openGraph).toMatchObject({
      title: 'Travel guides, page 2',
      alternateLocale: [],
    });
  });
});

describe('/guides/topics/<topic> and its pages', () => {
  it('show the guides of the topic', async () => {
    renderWithIntl(await TopicRoute(params({ topic: 'licence-and-law' })));
    expect(screen.getByRole('heading', { level: 1, name: 'Licence and law' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it('say where the topic is in the structured data', async () => {
    const { container } = renderWithIntl(await TopicRoute(params({ topic: 'road-trips' })));
    const data = JSON.parse(
      container.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}',
    ) as { itemListElement?: { name: string; item: string }[] };
    expect(data.itemListElement?.map(({ name, item }) => [name, item])).toEqual([
      ['Home', 'https://site.test/en'],
      ['Travel guides', 'https://site.test/en/guides'],
      ['Road trips', 'https://site.test/en/guides/topics/road-trips'],
    ]);
  });

  it.each(['no-such', 'ROAD_TRIPS', 'food-and-going-out'])(
    'have no topic "%s": unknown, or without a guide',
    async (topic) => {
      await expect(TopicRoute(params({ topic }))).rejects.toThrow(NOT_FOUND);
      await expect(TopicPageRoute(params({ topic, page: '1' }))).rejects.toThrow(NOT_FOUND);
      expect(await topicMetadata(params({ topic }))).toEqual({});
    },
  );

  it('have no topic in a language without guides of it', async () => {
    await expect(TopicRoute(params({ locale: 'vi', topic: 'licence-and-law' }))).rejects.toThrow(
      NOT_FOUND,
    );
  });

  it('have further pages, the first at the topic’s own address', async () => {
    const topic = 'road-trips';
    renderWithIntl(await TopicPageRoute(params({ topic, page: '2' })));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    await expect(TopicPageRoute(params({ topic, page: '1' }))).rejects.toEqual(
      movedTo('/en/guides/topics/road-trips'),
    );
    await expect(TopicPageRoute(params({ topic, page: '3' }))).rejects.toThrow(NOT_FOUND);
  });

  it('name themselves, with their introduction and their languages', async () => {
    const metadata = await topicMetadata(params({ topic: 'road-trips' }));
    expect(metadata.title).toBe('Road trips');
    expect(metadata.description).toMatch(/^Half-day and one-day rides/);
    expect(metadata.alternates).toEqual({
      canonical: 'https://site.test/en/guides/topics/road-trips',
      languages: {
        en: 'https://site.test/en/guides/topics/road-trips',
        vi: 'https://site.test/vi/guides/topics/road-trips',
        'x-default': 'https://site.test/en/guides/topics/road-trips',
      },
    });
    const second = await topicPageMetadata(params({ topic: 'road-trips', page: '2' }));
    expect(second.title).toBe('Road trips, page 2');
    expect(second.description).toBe(`Page 2 of 2. ${metadata.description}`);
    expect(second.alternates?.canonical).toBe(
      'https://site.test/en/guides/topics/road-trips/page/2',
    );
  });
});

describe('a guide whose slug is "page" or "topics"', () => {
  it('keeps its address: no route of its own stands there', () => {
    for (const folder of ['page', 'topics']) {
      expect(existsSync(join(import.meta.dirname, folder))).toBe(true);
      expect(existsSync(join(import.meta.dirname, folder, 'page.tsx'))).toBe(false);
      expect(existsSync(join(import.meta.dirname, folder, 'layout.tsx'))).toBe(false);
    }
  });
});
