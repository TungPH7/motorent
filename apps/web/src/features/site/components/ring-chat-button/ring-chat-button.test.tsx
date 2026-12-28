import { chatLink } from '@motorent/contracts/chat';
import { readFileSync } from 'node:fs';
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { ensureGtagStub } from '~/lib/measurement/gtag-stub';
import { gtagHost } from '~/lib/measurement/gtag';
import { ALL_CHANNELS, channelsOn, HANDLES } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { RingChatButton } from './ring-chat-button';

afterEach(() => {
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
});

describe('RingChatButton', () => {
  it('links to WhatsApp for en with the label around the circle', () => {
    const { container } = renderWithIntl(
      <RingChatButton site={siteFixture({ chatChannels: ALL_CHANNELS })} locale="en" />,
    );
    const link = screen.getByRole('link', { name: 'Chat on WhatsApp' });
    expect(link).toHaveAttribute(
      'href',
      chatLink('WHATSAPP', HANDLES.WHATSAPP, MESSAGES.en.chat.prefill),
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    // The label runs round a circle, repeated, in capitals; the link's name is what is read out.
    const textPath = container.querySelector('textPath');
    expect(textPath?.textContent).toBe('CHAT ON WHATSAPP · CHAT ON WHATSAPP · ');
    const circleId = textPath?.getAttribute('href')?.slice(1) ?? '';
    expect(container.querySelector(`[id="${circleId}"]`)?.tagName).toBe('path');
    expect(textPath?.closest('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it("names the page language's app when WhatsApp is off", () => {
    renderWithIntl(
      <RingChatButton site={siteFixture({ chatChannels: channelsOn('KAKAOTALK') })} locale="ko" />,
      { locale: 'ko' },
    );
    expect(
      screen.getByRole('link', { name: MESSAGES.ko.chat.ring.replace('{app}', '카카오톡') }),
    ).toHaveAttribute('href', chatLink('KAKAOTALK', HANDLES.KAKAOTALK, MESSAGES.ko.chat.prefill));
  });

  it('writes a long label once round the circle', () => {
    const { container } = renderWithIntl(
      <RingChatButton site={siteFixture({ chatChannels: channelsOn('MESSENGER') })} locale="fr" />,
      { locale: 'fr' },
    );
    expect(container.querySelector('textPath')?.textContent).toBe('DISCUTER SUR MESSENGER · ');
  });

  it('WeChat opens the dialog', async () => {
    const { user } = renderWithIntl(
      <RingChatButton
        site={siteFixture({
          chatChannels: channelsOn('WECHAT'),
          wechatQrUrl: 'https://photos.test/public/shop/shop/qr.jpg',
        })}
        locale="zh"
      />,
      { locale: 'zh' },
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '用微信聊天' }));
    const sheet = screen.getByRole('dialog');
    expect(sheet).toHaveTextContent(HANDLES.WECHAT);
    // Served by the site itself (/photos), as the CSP allows no outside image.
    expect(within(sheet).getByRole('img')).toHaveAttribute('src', '/photos/shop/shop/qr.jpg');
    await user.click(within(sheet).getByRole('button', { name: MESSAGES.zh.chat.close }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('counts a click as a lead of its app', async () => {
    ensureGtagStub(window);
    const { user } = renderWithIntl(
      <ContactTrackingProvider
        config={{ ga4Id: 'G-TEST1234', adsId: null, adsChatLabel: null, adsCallLabel: null }}
      >
        <RingChatButton site={siteFixture({ chatChannels: ALL_CHANNELS })} locale="en" />
      </ContactTrackingProvider>,
    );
    await user.click(screen.getByRole('link', { name: 'Chat on WhatsApp' }));
    expect(
      (gtagHost(window).dataLayer ?? []).map((entry) => Array.from<unknown>(entry))[0],
    ).toEqual(['event', 'generate_lead', { method: 'whatsapp', send_to: 'G-TEST1234' }]);
  });

  it('the letters stop turning while the ring is hovered or focused', () => {
    const css = readFileSync(`${import.meta.dirname}/ring-chat-button.module.css`, 'utf8');
    expect(css).toMatch(
      /\.ring:is\(:hover, :focus-visible\) \.letters\s*\{\s*animation-play-state: paused;\s*\}/,
    );
  });

  it('renders nothing without chat apps', () => {
    const { container } = renderWithIntl(
      <RingChatButton site={siteFixture({ chatChannels: [] })} locale="en" />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
