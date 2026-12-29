import type { PublicArticle } from '@motorent/contracts/public-articles';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { articleFixture, bikeModelFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { BikeDetailPage } from './bike-detail-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-13T06:00:00Z');
const DESCRIPTION = articleFixture({
  kind: 'MODEL',
  description: 'A light scooter for the coast road.',
  body: {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Easy to ride all day.' }] }],
  },
});
const detail = (
  overrides: Parameters<typeof bikeModelFixture>[0] = {},
  description: PublicArticle | null = null,
) =>
  renderWithIntl(
    <BikeDetailPage
      model={bikeModelFixture(overrides)}
      locale="en"
      rates={null}
      now={NOW}
      description={description}
      descriptionBody={description && <p>Easy to ride all day.</p>}
    />,
  );

describe('BikeDetailPage', () => {
  it('loads its first photo at once, first in line, and the others when scrolled to', () => {
    const base = 'https://photos.test/public/bike-models/lead';
    detail({ photos: [modelPhotoFixture(`${base}/1.jpg`), modelPhotoFixture(`${base}/2.jpg`)] });
    const [first, second] = screen.getAllByRole('img', { name: /^Honda Lead, photo/ });
    expect(first).toHaveAttribute('loading', 'eager');
    expect(first).toHaveAttribute('fetchpriority', 'high');
    expect(second).toHaveAttribute('loading', 'lazy');
  });

  it('lets only the first photo come alive (one living photo a page)', () => {
    const base = 'https://photos.test/public/bike-models/lead';
    const withDepth = (n: number) => ({
      ...modelPhotoFixture(`${base}/${n}.jpg`),
      depthUrl: `${base}/${n}.depth-a${n}.png`,
    });
    detail({ photos: [withDepth(1), withDepth(2)] });
    const [first, second] = screen.getAllByRole('img', { name: /^Honda Lead, photo/ });
    expect(first?.parentElement).toHaveAttribute('data-depth');
    expect(first?.parentElement).toHaveStyle({
      '--living-photo-depth': 'url("/photos/bike-models/lead/1.depth-a1.png")',
    });
    expect(second?.parentElement).not.toHaveAttribute('data-depth');
    // In the sideways gallery: a swipe scrolls it (touch-action: pan-x pan-y).
    expect(first?.parentElement).toHaveAttribute('data-in-scroller');
  });

  it('shows only the plans the shop offers', () => {
    detail({ weekVnd: 0, hourVnd: 0 });
    expect(screen.getByRole('heading', { level: 1, name: 'Honda Lead' })).toBeInTheDocument();
    const plans = screen.getByRole('region', { name: 'Prices' });
    expect(within(plans).getByText('Per day')).toBeInTheDocument();
    expect(within(plans).getByText('Per month')).toBeInTheDocument();
    expect(within(plans).queryByText('Per week')).not.toBeInTheDocument();
    expect(within(plans).queryByText('Per hour')).not.toBeInTheDocument();
    expect(within(plans).getByText('2.000.000 ₫')).toBeInTheDocument();
    expect(plans).not.toHaveTextContent(/(?<![\d.])0 ₫/);
  });

  it('says in words that the model needs no deposit, instead of 0 ₫', () => {
    detail({ depositVnd: 0 });
    const plans = screen.getByRole('region', { name: 'Prices' });
    expect(within(plans).getByText('Deposit').nextElementSibling).toHaveTextContent('None');
    expect(plans).not.toHaveTextContent(/(?<![\d.])0 ₫/);
  });

  it('lists only the specs that are known', () => {
    detail({ motorWatts: null, rangeKm: null });
    const specs = screen.getByRole('region', { name: 'Specs' });
    expect(within(specs).getByText('125 cc')).toBeInTheDocument();
    expect(within(specs).getByText('760 mm')).toBeInTheDocument();
    expect(within(specs).queryByText('Motor')).not.toBeInTheDocument();
    expect(within(specs).queryByText('Range')).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/null|NaN|undefined/);
  });

  it.each([
    [{ status: 'MAINTENANCE', availableFrom: null }, 'In maintenance'],
    [{ status: 'BACK_ON', availableFrom: '2026-12-14' }, 'Rented out, back on Monday, December 14'],
    [{ status: 'BACK_ON', availableFrom: '2026-12-13' }, 'Rented out, back today'],
    [{ status: 'BACK_ON', availableFrom: null }, 'Rented out'],
  ] as const)("says today's status in words: %o", (availability, words) => {
    detail({ availability });
    expect(screen.getByText(words)).toBeInTheDocument();
  });

  it('shows the CMS description when there is one', () => {
    detail({}, DESCRIPTION);
    expect(screen.getByText('A light scooter for the coast road.')).toBeInTheDocument();
    expect(screen.queryByText(/125 cc engine/)).not.toBeInTheDocument();
    const about = screen.getByRole('region', { name: 'About this bike' });
    expect(within(about).getByText('Easy to ride all day.')).toBeInTheDocument();
  });

  it('keeps the spec sentence without one', () => {
    detail();
    expect(screen.queryByRole('heading', { name: 'About this bike' })).not.toBeInTheDocument();
    expect(screen.getByText(/125 cc engine/)).toBeInTheDocument();
  });
});
