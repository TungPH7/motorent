import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import type { MaskBox } from '~/lib/photos/mask-box';
import { bikeModelFixture, bikeUnitFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { OtherBikes } from './other-bikes';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-29T06:00:00Z');
const BASE = 'https://photos.test/public/bike-models';
const model = (slug: string, name: string, overrides: Partial<PublicBikeModel> = {}) =>
  bikeModelFixture({
    slug,
    name,
    photos: [modelPhotoFixture(`${BASE}/${slug}/1.jpg`)],
    ...overrides,
  });

const EVO = model('evo', 'VinFast Evo');
const LEAD = model('lead', 'Honda Lead');
const SIRIUS = model('sirius', 'Yamaha Sirius', { dayVnd: 120_000 });
const VISION = model('vision', 'Honda Vision');

const show = (
  models: PublicBikeModel[],
  slug = 'evo',
  locale: Locale = 'en',
  boxes: Record<string, MaskBox> = {},
) =>
  renderWithIntl(
    <OtherBikes models={models} slug={slug} locale={locale} rates={null} now={NOW} boxes={boxes} />,
    { locale },
  );
const links = () => screen.queryAllByRole('link');
const palettes = () => links().map((link) => link.getAttribute('data-palette'));

describe('the shop’s other bikes', () => {
  it('are two, in the shop’s order, each a link with its name and price a day', () => {
    show([EVO, LEAD, SIRIUS, VISION]);
    expect(screen.getByRole('region', { name: 'Other bikes' })).toBeInTheDocument();
    expect(links().map((link) => [link.getAttribute('href'), link.textContent])).toEqual([
      ['/bikes/lead', expect.stringMatching(/Honda Lead\s*150\.000\s₫ a\sday$/)],
      ['/bikes/sirius', expect.stringMatching(/Yamaha Sirius\s*120\.000\s₫ a\sday$/)],
    ]);
  });

  it('leave out the model of the page', () => {
    show([EVO, LEAD, SIRIUS], 'lead');
    expect(links().map((link) => link.getAttribute('href'))).toEqual([
      '/bikes/evo',
      '/bikes/sirius',
    ]);
  });

  it('keep the colours they have on the bikes page', () => {
    show([EVO, LEAD, SIRIUS]);
    expect(palettes()).toEqual(['teal', 'orange']);
  });

  it('show the photo of the bike a poster starts with: the first free one', () => {
    const photos = (['RED', 'BLACK'] as const).map((color) => ({
      ...modelPhotoFixture(`${BASE}/lead/${color}.jpg`),
      color,
    }));
    const units = [
      bikeUnitFixture({
        plate: '43T1-000.01',
        color: 'RED',
        availability: { status: 'BACK_ON', availableFrom: '2027-01-03' },
      }),
      bikeUnitFixture({ plate: '43T1-000.02', color: 'BLACK' }),
    ];
    const { container } = show([EVO, { ...LEAD, photos, units }]);
    const shown = [...container.querySelectorAll('img')].map((image) => image.getAttribute('src'));
    expect(shown).toHaveLength(1);
    expect(shown[0]).toContain('BLACK.jpg');
  });

  it('draw the outline of a bike whose colour has no photo, in its paint', () => {
    const photos = [
      {
        ...modelPhotoFixture(`${BASE}/lead/RED.jpg`),
        depthUrl: `${BASE}/lead/RED.depth.png`,
        color: 'RED' as const,
      },
    ];
    const units = [bikeUnitFixture({ plate: '43T1-000.02', color: 'BLACK' })];
    const box = { width: 984, height: 900, left: 56, top: 27, boxWidth: 781, boxHeight: 810 };
    const { container } = show([EVO, { ...LEAD, photos, units }], 'evo', 'en', {
      '/photos/bike-models/lead/RED.jpg': box,
    });
    expect(
      screen.getByRole('img', { name: 'The shape of a Honda Lead in black paint' }),
    ).toBeInTheDocument();
    expect(links()[0]).toHaveTextContent('No photo yet');
    expect(container.querySelector('img')).toBeNull();
  });

  it('fade when rented out, with the day they are back', () => {
    show([
      EVO,
      { ...LEAD, availability: { status: 'BACK_ON', availableFrom: '2027-01-03' } },
      { ...SIRIUS, availability: { status: 'MAINTENANCE', availableFrom: null } },
    ]);
    const [lead, sirius] = links();
    expect(lead).toHaveAttribute('data-gone', 'true');
    expect(lead).toHaveTextContent('Back on 3 January');
    expect(sirius).toHaveTextContent('In maintenance');
  });

  it('say nothing of the status of a free one', () => {
    show([EVO, LEAD]);
    expect(links()[0]).not.toHaveAttribute('data-gone');
    expect(links()[0]).not.toHaveTextContent(/today/i);
  });

  it('do not show in a shop with one model', () => {
    const { container } = show([EVO]);
    expect(container).toBeEmptyDOMElement();
  });
});
