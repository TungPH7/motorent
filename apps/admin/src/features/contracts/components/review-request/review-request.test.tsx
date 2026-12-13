import type { Contract } from '@motorent/contracts/contracts';
import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, contractFixture, shopSettingsFixture } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ReviewRequest } from './review-request';

const REVIEW_LINK = 'https://g.page/r/fake-shop/review';
const askReview = translateVi('contracts.page.askReview');

function serveSettings(googleReviewUrl: string) {
  mswServer.use(
    http.get(apiUrl('/settings'), () =>
      HttpResponse.json({ ...shopSettingsFixture, googleReviewUrl }),
    ),
  );
}

function returned(overrides: Partial<Contract['customer']> = {}): Contract {
  const contract = contractFixture();
  return {
    ...contract,
    status: 'RETURNED',
    customer: { ...contract.customer, ...overrides },
  };
}

describe('ReviewRequest', () => {
  it("offers a WhatsApp review request in the guest's language once the bike is back", async () => {
    serveSettings(REVIEW_LINK);
    renderWithProviders(
      <ReviewRequest
        contract={returned({ fullName: 'Kim & Lee', phone: '+82 10-1234-5678', nationality: 'KR' })}
      />,
    );
    const link = await screen.findByRole('link', { name: askReview });
    const href = link.getAttribute('href') ?? '';
    expect(href.startsWith('https://wa.me/821012345678?text=')).toBe(true);
    const text = decodeURIComponent(href.split('?text=')[1] ?? '');
    expect(text).toContain('Kim & Lee');
    expect(text).toContain('리뷰');
    expect(text).toContain(shopSettingsFixture.shortName);
    expect(text).toContain(REVIEW_LINK);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('offers nothing while the bike is out or without a review link', async () => {
    serveSettings(REVIEW_LINK);
    const out = renderWithProviders(<ReviewRequest contract={contractFixture()} />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('link', { name: askReview })).toBeNull();
    out.unmount();

    serveSettings('');
    renderWithProviders(<ReviewRequest contract={returned()} />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('link', { name: askReview })).toBeNull();
  });

  it('dials a number written the Vietnamese way, and offers nothing for one that is not a number', async () => {
    serveSettings(REVIEW_LINK);
    const home = renderWithProviders(
      <ReviewRequest contract={returned({ phone: '0905 123 456', nationality: 'VN' })} />,
    );
    const link = await screen.findByRole('link', { name: askReview });
    expect(link.getAttribute('href')?.startsWith('https://wa.me/84905123456?text=')).toBe(true);
    home.unmount();

    renderWithProviders(<ReviewRequest contract={returned({ phone: '0905 123 456 (Zalo)' })} />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('link', { name: askReview })).toBeNull();
  });
});
