import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadModelDescription } from '~/lib/api/articles-data';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import {
  articleFixture,
  bikeModelFixture,
  bikeUnitFixture,
  siteFixture,
} from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import Page, { generateMetadata } from './page';

vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/bikes/honda-lead'),
);
vi.mock('~/lib/api/articles-data', () => ({ loadModelDescription: vi.fn() }));
vi.mock('~/lib/api/site-data', () => ({ getBikeModels: vi.fn(), getSite: vi.fn() }));
vi.mock('~/config/env/server-env', () => ({
  serverEnv: () => ({ SITE_URL: 'https://motorent.test' }),
}));
vi.mock('~/features/chat/components/chat-dock/site-chat-dock', () => ({
  SiteChatDock: () => null,
}));
vi.mock('~/components/seo/json-ld', () => ({ JsonLd: () => null }));
vi.mock('~/lib/seo/site-page-metadata', () => ({
  sitePageMetadata: (input: Record<string, unknown>) => Promise.resolve(input),
}));
vi.mock('~/lib/i18n/metadata-locale', () => ({
  metadataLocale: async (params: Promise<{ locale: string }>) => (await params).locale,
}));

const model = bikeModelFixture();
const at = (query: Record<string, string | string[]>) => ({
  params: Promise.resolve({ locale: 'en', slug: model.slug }),
  searchParams: Promise.resolve(query),
});
const params = at({});
const description = (preview: boolean) =>
  articleFixture({ kind: 'MODEL', description: 'From the CMS.', preview });

beforeEach(() => {
  vi.mocked(getBikeModels).mockResolvedValue([model]);
  vi.mocked(getSite).mockResolvedValue(siteFixture());
  vi.mocked(loadModelDescription).mockResolvedValue(null);
});

describe('bike page', () => {
  it('describes the model with its CMS description when there is one', async () => {
    vi.mocked(loadModelDescription).mockResolvedValue(description(false));
    expect(await generateMetadata(params)).toMatchObject({ description: 'From the CMS.' });
    expect(await generateMetadata(params)).not.toHaveProperty('robots');
    renderWithIntl(await Page(params));
    expect(screen.getByText('From the CMS.')).toBeInTheDocument();
    expect(screen.queryByText('Draft preview')).not.toBeInTheDocument();
  });

  it('falls back to the spec sentence in the metadata without one', async () => {
    expect(await generateMetadata(params)).toMatchObject({
      description: expect.stringContaining('125 cc') as string,
    });
  });

  describe('opened at one of its bikes', () => {
    const plates = ['43T1-000.01', '43T1-000.02'];
    beforeEach(() => {
      const units = plates.map((plate) => bikeUnitFixture({ plate }));
      vi.mocked(getBikeModels).mockResolvedValue([{ ...model, units }]);
    });
    const checked = () =>
      screen.getAllByRole<HTMLInputElement>('radio').findIndex((radio) => radio.checked);

    it.each([
      [{ bike: '43T1-000.02' }, 1],
      [{ bike: '43T1-999.99' }, 0],
      [{ bike: ['43T1-000.02', '43T1-000.01'] }, 0],
      [{}, 0],
    ])('has the bike of %o picked', async (query, place) => {
      renderWithIntl(await Page(at(query)));
      expect(checked()).toBe(place);
    });

    it('keeps the page’s own address, without the bike', async () => {
      expect(await generateMetadata(at({ bike: '43T1-000.02' }))).toMatchObject({
        path: `/bikes/${model.slug}`,
      });
    });
  });

  it('shows the shop’s other models, not itself', async () => {
    vi.mocked(getBikeModels).mockResolvedValue([
      model,
      bikeModelFixture({ slug: 'yamaha-sirius', name: 'Yamaha Sirius' }),
    ]);
    renderWithIntl(await Page(params));
    const others = screen.getByRole('region', { name: 'Other bikes' });
    expect(
      within(others)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/bikes/yamaha-sirius']);
  });

  it('shows a draft under a banner and keeps it out of search engines', async () => {
    vi.mocked(loadModelDescription).mockResolvedValue(description(true));
    expect(await generateMetadata(params)).toMatchObject({
      robots: { index: false, follow: false },
    });
    renderWithIntl(await Page(params));
    expect(screen.getByText('Draft preview').closest('[role=status]')).toBeInTheDocument();
  });
});
