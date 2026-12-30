import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getGuideEntries, loadPage } from '~/lib/api/articles-data';
import type * as ArticlesData from '~/lib/api/articles-data';
import { STORY_OBJECTS_URL } from '~/lib/story/story-objects';
import {
  articleEntryFixture,
  articleFixture,
  bikeModelFixture,
  siteFixture,
} from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { HomeStory } from './home-story';
import type * as StoryView from './home-story-view';
import { useStoryGate } from './use-story-gate';

vi.mock('./use-story-gate', () => ({ useStoryGate: vi.fn() }));
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/'),
);
vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
/** Frame 5's read of the guide list, frame 9's of the FAQ; the rest of the module as it is. */
vi.mock('~/lib/api/articles-data', async (importOriginal) => ({
  ...(await importOriginal<typeof ArticlesData>()),
  getGuideEntries: vi.fn(),
  loadPage: vi.fn(),
}));
/** Makes the view fail, as a chunk that cannot load after a deploy. */
const view = vi.hoisted(() => ({ fails: false }));
vi.mock('./home-story-view', async (importOriginal) => {
  const actual = await importOriginal<typeof StoryView>();
  return {
    HomeStoryView: (props: StoryView.HomeStoryViewProps) => {
      if (view.fails) throw new Error('Loading chunk 1n_loo7bmloz9 failed.');
      return actual.HomeStoryView(props);
    },
  };
});

const props = () => ({ site: siteFixture(), models: [bikeModelFixture()], locale: 'en' as const });
const gateRef = vi.fn();
const shown = vi.fn();
/** The published FAQ, with one question. */
const faqArticle = () =>
  articleFixture({
    kind: 'PAGE',
    page: 'FAQ',
    slug: '',
    body: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Do you lend helmets?' }],
        },
        { type: 'paragraph', content: [{ type: 'text', text: 'Two with every bike.' }] },
      ],
    },
  });

beforeEach(() => {
  view.fails = false;
  shown.mockClear();
  vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: false, shown });
  vi.mocked(getGuideEntries).mockResolvedValue([]);
  vi.mocked(loadPage).mockResolvedValue(null);
});

describe('HomeStory', () => {
  it('the loader renders only its sentinel while the gate is closed', async () => {
    const { container } = renderWithIntl(await HomeStory(props()));
    const sentinel = container.querySelector('[data-story-gate]');
    expect(sentinel).toBeInTheDocument();
    expect(gateRef).toHaveBeenCalledWith(sentinel);
    expect(container.children).toHaveLength(1);
    expect(container.querySelector('[data-story]')).toBeNull();
    // The gate preloads the view's own chunk on the first scroll.
    const [preload] = vi.mocked(useStoryGate).mock.calls[0] ?? [];
    expect(await preload?.()).toHaveProperty('HomeStoryView');
  });

  it('renders the story root with the road once the gate opens', async () => {
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const { container } = renderWithIntl(await HomeStory(props()));
    await waitFor(() => expect(container.querySelector('[data-story]')).toBeInTheDocument());
    // The gate hears that the story is there, and lets the browser anchor the scroll again.
    expect(shown).toHaveBeenCalled();
    const root = container.querySelector('[data-story]');
    // The story comes right after its sentinel, which stays.
    expect(container.querySelector('[data-story-gate]')?.nextElementSibling).toBe(root);
    const road = root?.lastElementChild;
    expect(road).toHaveAttribute('aria-hidden', 'true');
    expect(road?.querySelector('use')).toHaveAttribute('href', `${STORY_OBJECTS_URL}#scooter`);
    // Frame 4 opens the story, its words worked out on the server.
    expect(root?.firstElementChild).toBe(
      screen.getByRole('region', { name: MESSAGES.en.story.steps.title }),
    );
    expect(root?.firstElementChild?.querySelector('use')).toHaveAttribute(
      'href',
      expect.stringContaining(STORY_OBJECTS_URL),
    );
  });

  it('frame 5 follows frame 4 with the newest guides of the language', async () => {
    vi.mocked(getGuideEntries).mockResolvedValue([
      articleEntryFixture({ title: 'The Son Tra loop', topic: 'ROAD_TRIPS' }),
      articleEntryFixture({ id: 'art2', locale: 'vi', title: 'Vòng Sơn Trà', topic: 'ROAD_TRIPS' }),
    ]);
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const { container } = renderWithIntl(await HomeStory(props()));
    await waitFor(() => expect(container.querySelector('[data-story]')).toBeInTheDocument());
    const frames = container.querySelectorAll('[data-story] > section');
    expect(frames[0]).toBe(screen.getByRole('region', { name: MESSAGES.en.story.steps.title }));
    const guides = screen.getByRole('region', { name: MESSAGES.en.story.guides.title });
    expect(frames[1]).toBe(guides);
    expect(guides).toHaveTextContent('The Son Tra loop');
    expect(guides).not.toHaveTextContent('Vòng Sơn Trà');
  });

  it('renders the story without frame 5 when the guide list rejects', async () => {
    vi.mocked(getGuideEntries).mockRejectedValue(new Error('Public articles unavailable'));
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const { container } = renderWithIntl(await HomeStory(props()));
    expect(warned).toHaveBeenCalledWith('Home story: the guide list could not be read');
    await waitFor(() => expect(container.querySelector('[data-story]')).toBeInTheDocument());
    expect(screen.getByRole('region', { name: MESSAGES.en.story.steps.title })).toBeInTheDocument();
    // Frames 4, 6 and 7.
    expect(container.querySelectorAll('[data-story] > section')).toHaveLength(3);
    expect(container).not.toHaveTextContent(MESSAGES.en.story.guides.title);
  });

  it('frame 6 follows the guides with the prices, and goes when no model has a day price', async () => {
    vi.mocked(getGuideEntries).mockResolvedValue([articleEntryFixture({ topic: 'ROAD_TRIPS' })]);
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const { container, unmount } = renderWithIntl(await HomeStory(props()));
    await waitFor(() => expect(container.querySelector('[data-story]')).toBeInTheDocument());
    const prices = screen.getByRole('region', { name: MESSAGES.en.story.prices.title });
    expect(container.querySelectorAll('[data-story] > section')[2]).toBe(prices);
    expect(prices).toHaveTextContent('Honda Lead');
    unmount();

    const priceless = { ...props(), models: [bikeModelFixture({ dayVnd: 0 })] };
    const other = renderWithIntl(await HomeStory(priceless));
    await waitFor(() => expect(other.container.querySelector('[data-story]')).toBeInTheDocument());
    // Frames 4, 5 and 7.
    expect(other.container.querySelectorAll('[data-story] > section')).toHaveLength(3);
    expect(other.container).not.toHaveTextContent(MESSAGES.en.story.prices.title);
  });

  it('frame 7 follows the prices with the licence the models need, and is always there', async () => {
    vi.mocked(getGuideEntries).mockResolvedValue([articleEntryFixture({ topic: 'ROAD_TRIPS' })]);
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const { container, unmount } = renderWithIntl(await HomeStory(props()));
    await waitFor(() => expect(container.querySelector('[data-story]')).toBeInTheDocument());
    const licence = screen.getByRole('region', { name: MESSAGES.en.story.licence.title });
    expect(container.querySelectorAll('[data-story] > section')[3]).toBe(licence);
    expect(licence).toHaveTextContent('Honda Lead needs a class A1 motorbike licence.');
    unmount();

    renderWithIntl(await HomeStory({ ...props(), models: [] }));
    expect(
      await screen.findByRole('region', { name: MESSAGES.en.story.licence.title }),
    ).toBeInTheDocument();
  });

  it('frame 8 follows the licence with the Google rating, and goes without one', async () => {
    vi.mocked(getGuideEntries).mockResolvedValue([articleEntryFixture({ topic: 'ROAD_TRIPS' })]);
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const site = siteFixture({ googleRating: { stars: 4.8, reviewCount: 120 } });
    const { container, unmount } = renderWithIntl(await HomeStory({ ...props(), site }));
    await waitFor(() => expect(container.querySelector('[data-story]')).toBeInTheDocument());
    const rating = screen.getByRole('region', { name: MESSAGES.en.story.rating.title });
    expect(container.querySelectorAll('[data-story] > section')[4]).toBe(rating);
    expect(rating).toHaveTextContent('120 reviews');
    unmount();

    const other = renderWithIntl(await HomeStory(props()));
    await waitFor(() => expect(other.container.querySelector('[data-story]')).toBeInTheDocument());
    // Frames 4 to 7.
    expect(other.container.querySelectorAll('[data-story] > section')).toHaveLength(4);
    expect(other.container).not.toHaveTextContent(MESSAGES.en.story.rating.title);
  });

  it('frame 9 closes the story with the first questions of the FAQ, before the road', async () => {
    vi.mocked(loadPage).mockResolvedValue(faqArticle());
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const site = siteFixture({ googleRating: { stars: 4.8, reviewCount: 120 } });
    const { container } = renderWithIntl(await HomeStory({ ...props(), site }));
    expect(loadPage).toHaveBeenCalledWith('FAQ', 'en');
    await waitFor(() => expect(container.querySelector('[data-story]')).toBeInTheDocument());
    const faq = screen.getByRole('region', { name: MESSAGES.en.story.faq.title });
    expect([...container.querySelectorAll('[data-story] > section')].at(-1)).toBe(faq);
    expect(faq.previousElementSibling).toBe(
      screen.getByRole('region', { name: MESSAGES.en.story.rating.title }),
    );
    expect(faq).toHaveTextContent('Do you lend helmets?');
    expect(faq).toHaveTextContent('Two with every bike.');
  });

  it('renders without frame 9 when the FAQ read fails', async () => {
    vi.mocked(loadPage).mockRejectedValue(new Error('Public articles unavailable'));
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const { container } = renderWithIntl(await HomeStory(props()));
    expect(warned).toHaveBeenCalledWith('Home story: the FAQ could not be read');
    await waitFor(() => expect(container.querySelector('[data-story]')).toBeInTheDocument());
    // Frames 4, 6 and 7.
    expect(container.querySelectorAll('[data-story] > section')).toHaveLength(3);
    expect(container).not.toHaveTextContent(MESSAGES.en.story.faq.title);
  });

  it('a view that fails to load leaves the sentinel alone, not the error page', async () => {
    view.fails = true;
    const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(useStoryGate).mockReturnValue({ ref: gateRef, open: true, shown });
    const { container } = renderWithIntl(await HomeStory(props()));
    await waitFor(() => expect(reported).toHaveBeenCalled());
    expect(container.querySelector('[data-story]')).toBeNull();
    expect(container.querySelector('[data-story-gate]')).toBeInTheDocument();
  });
});
