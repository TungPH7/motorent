import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadModelDescription } from '~/lib/api/articles-data';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { articleFixture, bikeModelFixture } from '~/testing/msw/public-api';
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
const params = { params: Promise.resolve({ locale: 'en', slug: model.slug }) };
const description = (preview: boolean) =>
  articleFixture({ kind: 'MODEL', description: 'From the CMS.', preview });

beforeEach(() => {
  vi.mocked(getBikeModels).mockResolvedValue([model]);
  vi.mocked(getSite).mockResolvedValue({ rates: null } as Awaited<ReturnType<typeof getSite>>);
  vi.mocked(loadModelDescription).mockResolvedValue(null);
});

describe('bike page', () => {
  it('describes the model with its CMS description when there is one', async () => {
    vi.mocked(loadModelDescription).mockResolvedValue(description(false));
    expect(await generateMetadata(params)).toMatchObject({ description: 'From the CMS.' });
    expect(await generateMetadata(params)).not.toHaveProperty('robots');
    renderWithIntl(await Page(params));
    expect(screen.getByText('From the CMS.')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('falls back to the spec sentence in the metadata without one', async () => {
    expect(await generateMetadata(params)).toMatchObject({
      description: expect.stringContaining('125 cc') as string,
    });
  });

  it('shows a draft under a banner and keeps it out of search engines', async () => {
    vi.mocked(loadModelDescription).mockResolvedValue(description(true));
    expect(await generateMetadata(params)).toMatchObject({
      robots: { index: false, follow: false },
    });
    renderWithIntl(await Page(params));
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
