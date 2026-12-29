import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { gtagHost } from '~/lib/measurement/gtag';
import { ensureGtagStub } from '~/lib/measurement/gtag-stub';
import { channelsOn } from '~/testing/chat-fixtures';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { PricePage } from '../price-page/price-page';

afterEach(() => {
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
});

describe('the price sign’s message button', () => {
  it.each([
    ['a chat link', channelsOn('WHATSAPP'), 'link', /^Message us/, 'whatsapp'],
    ['the WeChat sheet', channelsOn('WECHAT'), 'button', /^Message us/, 'wechat'],
    ['a call', [], 'link', 'Call us', 'call'],
  ] as const)('counts %s as a contact, once', async (_, chatChannels, role, name, method) => {
    ensureGtagStub(window);
    const { user } = renderWithIntl(
      <ContactTrackingProvider
        config={{ ga4Id: 'G-TEST1234', adsId: null, adsChatLabel: null, adsCallLabel: null }}
      >
        <PricePage
          models={[bikeModelFixture()]}
          locale="en"
          site={siteFixture({ chatChannels: [...chatChannels] })}
          now={new Date('2026-12-13T06:00:00Z')}
        />
      </ContactTrackingProvider>,
    );
    await user.click(screen.getByRole(role, { name }));
    const calls = (gtagHost(window).dataLayer ?? []).map((entry) => Array.from<unknown>(entry));
    expect(calls).toEqual([['event', 'generate_lead', { method, send_to: 'G-TEST1234' }]]);
  });
});
