import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { bikeModelFixture, modelPhotoFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import styles from './bike-ad.module.css';
import { BikeAd, type BikeAdProps } from './bike-ad';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides'),
);

const model = (slug: string, name: string, dayVnd: number) =>
  bikeModelFixture({
    slug,
    name,
    dayVnd,
    photos: [modelPhotoFixture(`https://photos.test/public/bike-models/${slug}/1.jpg`)],
  });
const MODELS = [
  model('evo', 'VinFast Evo', 150_000),
  model('lead', 'Honda Lead', 140_000),
  model('sirius', 'Yamaha Sirius', 120_000),
  model('vision', 'Honda Vision', 130_000),
];
const show = (props: Partial<BikeAdProps> = {}, locale: Locale = 'en') =>
  renderWithIntl(
    <BikeAd models={MODELS} delivery={siteFixture().delivery} boxes={{}} {...props} />,
    { locale },
  );

describe('BikeAd', () => {
  it('names the shop’s first three models with their price a day', () => {
    const { container } = show();
    const ad = screen.getByRole('region', { name: 'Need a bike for the ride?' });
    const bikes = within(within(ad).getByRole('list')).getAllByRole('link');
    expect(bikes.map((link) => link.getAttribute('href'))).toEqual([
      '/bikes/evo',
      '/bikes/lead',
      '/bikes/sirius',
    ]);
    expect(bikes[1]).toHaveTextContent(/Honda Lead/);
    expect(bikes[1]).toHaveTextContent(/140\.000\s₫ a day/);
    expect(within(ad).getByRole('link', { name: 'See our bikes' })).toHaveAttribute(
      'href',
      '/bikes',
    );
    for (const image of container.querySelectorAll('img')) {
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).toHaveAttribute('alt', '');
    }
  });

  it('is read and focused in the order it is drawn: the words, the bikes, the way to them all', () => {
    show();
    const ad = screen.getByRole('region', { name: 'Need a bike for the ride?' });
    const links = within(ad).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/bikes/evo',
      '/bikes/lead',
      '/bikes/sirius',
      '/bikes',
    ]);
  });

  it('shows the models that have a photo first, and leaves no empty place for a missing one', () => {
    const plain = { ...model('plain', 'Honda Plain', 100_000), photos: [] };
    const { container, unmount } = show({ models: [plain, ...MODELS.slice(0, 2)] });
    const names = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(names.map((name) => /Evo|Lead|Plain/.exec(name)?.[0])).toEqual(['Evo', 'Lead', 'Plain']);
    expect(container.querySelectorAll(`.${styles.stand}`)).toHaveLength(2);
    unmount();
    const other = show({ models: [plain] });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(other.container.querySelector(`.${styles.stand}`)).toBeNull();
  });

  it('has a line for each model the shop has, and is not there without one', () => {
    show({ models: MODELS.slice(0, 1) }).unmount();
    show({ models: MODELS.slice(0, 1) });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    const { container } = show({ models: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it('says the shop brings the bike only when its delivery rule says so', () => {
    show().unmount();
    show();
    expect(screen.getByText(/We bring it to your hotel\./)).toBeInTheDocument();
    const { container } = show({ delivery: { freeDistanceMeters: 0, feePerKmVnd: 0 } });
    expect(container).not.toHaveTextContent('We bring it');
  });
});
