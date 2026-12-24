import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { gtagHost } from '~/lib/measurement/gtag';
import { ensureGtagStub } from '~/lib/measurement/gtag-stub';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ShopDetails } from './shop-details';

afterEach(() => {
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
});

describe('ShopDetails phone link', () => {
  it('counts a tap on the phone number as a call', async () => {
    ensureGtagStub(window);
    const { user } = renderWithIntl(
      <ContactTrackingProvider
        config={{ ga4Id: 'G-TEST1234', adsId: null, adsChatLabel: null, adsCallLabel: null }}
      >
        <ShopDetails site={siteFixture()} locale="en" idPrefix="x" />
      </ContactTrackingProvider>,
    );
    await user.click(screen.getByRole('link', { name: '+84 905 000 111' }));
    const [entry] = gtagHost(window).dataLayer ?? [];
    expect(Array.from<unknown>(entry ?? [])).toEqual([
      'event',
      'generate_lead',
      { method: 'call', send_to: 'G-TEST1234' },
    ]);
  });
});
