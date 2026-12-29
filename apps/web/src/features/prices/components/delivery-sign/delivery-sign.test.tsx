import type { PublicSite } from '@motorent/contracts/public-site';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { locales, type Locale } from '~/config/i18n';
import { channelsOn } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { DeliverySign } from './delivery-sign';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const POINT = { lat: 16.0544, lng: 108.2022 };
const BIKE = { src: '/photos/lead.jpg', style: {}, cutOut: true };

function show(site: Partial<PublicSite> = {}, locale: Locale = 'en') {
  return renderWithIntl(
    <DeliverySign
      site={siteFixture({ chatChannels: channelsOn('WHATSAPP'), ...site })}
      locale={locale}
      bike={BIKE}
    />,
    { locale },
  );
}

const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
/** The road sign, line by line. */
const lines = () =>
  screen
    .getAllByRole('term')
    .map((term) => [plain(term.textContent), plain(term.nextElementSibling?.textContent)]);

describe('DeliverySign', () => {
  it('writes the shop’s rule in a sentence, and on the road sign', () => {
    show();
    expect(screen.getByRole('region', { name: 'Delivery' })).toBeInTheDocument();
    expect(plain(screen.getByText(/^We bring the bike/).textContent)).toBe(
      'We bring the bike to your hotel. It is free within 2 km of the shop by road. ' +
        'Farther away, each extra km costs 15.000 ₫, rounded to the nearest km.',
    );
    expect(lines()).toEqual([
      ['Up to 2 km', 'Free'],
      ['3 km', '15.000 ₫'],
      ['4 km', '30.000 ₫'],
      ['5 km', '45.000 ₫'],
    ]);
  });

  it('changes with the rule: paid from the first kilometre', () => {
    show({ delivery: { freeDistanceMeters: 0, feePerKmVnd: 10_000 } });
    expect(plain(screen.getByText(/^We bring the bike/).textContent)).toContain(
      'Each km from the shop by road costs 10.000 ₫',
    );
    expect(lines()).toEqual([
      ['1 km', '10.000 ₫'],
      ['2 km', '20.000 ₫'],
      ['3 km', '30.000 ₫'],
    ]);
  });

  it('changes with the rule: always free', () => {
    show({ delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 0 } });
    expect(screen.getByText(/it is always free/)).toBeInTheDocument();
    expect(lines()).toEqual([['To your hotel', 'Free']]);
  });

  it('is gone until the shop has a rule', () => {
    const { container } = show({ delivery: { freeDistanceMeters: 0, feePerKmVnd: 0 } });
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the shop on the map beside the sign, and no bike there', () => {
    const { container } = show({ mapPoint: POINT });
    const map = screen.getByRole('figure');
    expect(map).toHaveTextContent('The red pin is our shop.');
    expect(within(map).getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute(
      'href',
      expect.stringContaining('16.0544,108.2022'),
    );
    expect(container.querySelector('img')).toBeNull();
    expect(screen.queryByRole('link', { name: /hotel/ })).toBeNull();
  });

  it('without the shop’s place, parks a bike by the sign and asks for the hotel’s name', () => {
    const { container } = show();
    expect(screen.queryByRole('figure')).toBeNull();
    const photo = container.querySelector('img');
    expect(photo).toHaveAttribute('alt', '');
    expect(photo).toHaveAttribute('loading', 'lazy');
    const link = screen.getByRole('link', { name: /^Not sure how far it is\?/ });
    const href = new URL(link.getAttribute('href') ?? '');
    expect(href.origin).toBe('https://wa.me');
    expect(href.searchParams.get('text')).toContain('hotel');
  });

  it('asks nothing without a chat app that has a link', () => {
    for (const chatChannels of [[], channelsOn('WECHAT')]) {
      const { unmount } = show({ chatChannels });
      expect(screen.queryByRole('link')).toBeNull();
      unmount();
    }
  });

  it.each(locales)('has its words in %s', (locale) => {
    const { container } = show({ mapPoint: POINT }, locale);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      MESSAGES[locale].prices.delivery.title,
    );
    expect(container.textContent).not.toMatch(/prices\.|\{\w+\}/);
  });
});
