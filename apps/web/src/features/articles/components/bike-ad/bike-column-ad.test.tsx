import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture, modelPhotoFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { BikeColumnAd } from './bike-column-ad';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides/x'),
);

const model = (slug: string, name: string, photo = true) =>
  bikeModelFixture({
    slug,
    name,
    dayVnd: 150_000,
    photos: photo
      ? [modelPhotoFixture(`https://photos.test/public/bike-models/${slug}/1.jpg`)]
      : [],
  });
const show = (models: ReturnType<typeof model>[]) =>
  renderWithIntl(<BikeColumnAd models={models} delivery={siteFixture().delivery} boxes={{}} />);

describe('BikeColumnAd', () => {
  it('has the shop’s first three models, each a line with its price a day', () => {
    show([
      model('evo', 'VinFast Evo'),
      model('lead', 'Honda Lead'),
      model('sirius', 'Yamaha Sirius'),
      model('vision', 'Honda Vision'),
    ]);
    const ad = screen.getByRole('region', { name: 'Need a bike for the ride?' });
    const links = within(ad).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/bikes/evo',
      '/bikes/lead',
      '/bikes/sirius',
    ]);
    expect(links[0]).toHaveTextContent(/^VinFast Evo\s*150\.000\s₫ a day$/);
    expect(ad.querySelectorAll('img')).toHaveLength(3);
  });

  it('has a line without a photo for a model that has none, and is not there without models', () => {
    const { container, unmount } = show([model('evo', 'VinFast Evo', false)]);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(container.querySelector('img')).toBeNull();
    unmount();
    expect(show([]).container).toBeEmptyDOMElement();
  });
});
