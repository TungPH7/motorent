import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { ensureGtagStub } from '~/lib/measurement/gtag-stub';
import { gtagHost, type ConversionConfig } from '~/lib/measurement/gtag';
import { ALL_CHANNELS } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import type { Locale } from '~/config/i18n';
import { ChatDock } from './chat-dock';

vi.mock('next-intl/server', async () => {
  const { createTranslator } = await import('next-intl');
  const { MESSAGES: messages } = await import('~/testing/render');
  return {
    getTranslations: ({ locale, namespace }: { locale: Locale; namespace: 'chat' }) =>
      Promise.resolve(createTranslator({ locale, messages: messages[locale], namespace })),
  };
});

const CONFIG: ConversionConfig = {
  ga4Id: 'G-TEST1234',
  adsId: 'AW-123456789',
  adsChatLabel: 'chatLabel',
  adsCallLabel: 'callLabel',
};

const site = () => siteFixture({ chatChannels: ALL_CHANNELS });

function events(): unknown[][] {
  return (gtagHost(window).dataLayer ?? []).map((entry) => Array.from<unknown>(entry));
}

beforeEach(() => {
  ensureGtagStub(window);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
});

async function renderDock(config: ConversionConfig | null) {
  const element = await ChatDock({ site: site(), shopName: 'Tiệm Thử', locale: 'en' });
  return renderWithIntl(
    <ContactTrackingProvider config={config}>{element}</ContactTrackingProvider>,
  );
}

describe('contact clicks', () => {
  it('counts a click on a chat button of the dock with its app', async () => {
    const { user } = await renderDock(CONFIG);
    await user.click(screen.getByRole('link', { name: 'WhatsApp' }));
    expect(events()).toEqual([
      ['event', 'generate_lead', { method: 'whatsapp', send_to: 'G-TEST1234' }],
      ['event', 'conversion', { send_to: 'AW-123456789/chatLabel' }],
    ]);
  });

  it('counts a click on the call button with the call label', async () => {
    const { user } = await renderDock(CONFIG);
    await user.click(screen.getByRole('button', { name: 'More ways to contact us' }));
    await user.click(screen.getByRole('link', { name: 'Call us' }));
    expect(events()).toEqual([
      ['event', 'generate_lead', { method: 'call', send_to: 'G-TEST1234' }],
      ['event', 'conversion', { send_to: 'AW-123456789/callLabel' }],
    ]);
  });

  it('counts the lone call button of a shop with a phone and no chat app', async () => {
    const element = await ChatDock({
      site: siteFixture({ chatChannels: [] }),
      shopName: 'Tiệm Thử',
      locale: 'en',
    });
    const { user } = renderWithIntl(
      <ContactTrackingProvider config={CONFIG}>{element}</ContactTrackingProvider>,
    );
    await user.click(screen.getByRole('link', { name: 'Call us' }));
    expect(events()[0]).toEqual([
      'event',
      'generate_lead',
      { method: 'call', send_to: 'G-TEST1234' },
    ]);
  });

  it('counts the WeChat button too, which opens a sheet instead of a link', async () => {
    const { user } = await renderDock(CONFIG);
    await user.click(screen.getByRole('button', { name: 'More ways to contact us' }));
    await user.click(screen.getByRole('button', { name: 'WeChat' }));
    expect(events()[0]).toEqual([
      'event',
      'generate_lead',
      { method: 'wechat', send_to: 'G-TEST1234' },
    ]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('counts nothing while measurement is off', async () => {
    const { user } = await renderDock(null);
    await user.click(screen.getByRole('link', { name: 'WhatsApp' }));
    expect(events()).toEqual([]);
  });
});
