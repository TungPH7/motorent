import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { gtagHost } from '~/lib/measurement/gtag';
import { ensureGtagStub } from '~/lib/measurement/gtag-stub';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ShopContact } from './shop-contact';

afterEach(() => {
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
});

describe('ShopContact chat links', () => {
  it('counts a click on a chat app as a lead with that app', async () => {
    ensureGtagStub(window);
    const { user } = renderWithIntl(
      <ContactTrackingProvider
        config={{ ga4Id: 'G-TEST1234', adsId: null, adsChatLabel: null, adsCallLabel: null }}
      >
        <ShopContact
          site={siteFixture({ chatChannels: [{ app: 'ZALO', handle: '84905000111' }] })}
          locale="en"
        />
      </ContactTrackingProvider>,
    );
    await user.click(screen.getByRole('link', { name: 'Zalo' }));
    const [entry] = gtagHost(window).dataLayer ?? [];
    expect(Array.from<unknown>(entry ?? [])).toEqual([
      'event',
      'generate_lead',
      { method: 'zalo', send_to: 'G-TEST1234' },
    ]);
  });
});
