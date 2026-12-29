import type { ChatApp } from '@motorent/contracts/chat';
import { act, screen } from '@testing-library/react';
import { join } from 'node:path';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { questionContact } from '~/lib/chat/question-contact';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { gtagHost } from '~/lib/measurement/gtag';
import { ensureGtagStub } from '~/lib/measurement/gtag-stub';
import { channelsOn } from '~/testing/chat-fixtures';
import { blocks, readCss, rulesOf } from '~/testing/css-blocks';
import { siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { NextIntlClientProvider } from 'next-intl';
import { QuestionSlip } from './question-slip';

const opened = vi.fn<typeof window.open>(() => null);

beforeEach(() => {
  opened.mockClear();
  vi.stubGlobal('open', opened);
});
afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
});

function show(apps: ChatApp[], locale: Locale = 'en') {
  ensureGtagStub(window);
  const contact = questionContact(siteFixture({ chatChannels: channelsOn(...apps) }), locale);
  if (!contact) throw new Error('no contact');
  return renderWithIntl(
    <ContactTrackingProvider
      config={{ ga4Id: 'G-TEST1234', adsId: null, adsChatLabel: null, adsCallLabel: null }}
    >
      <QuestionSlip contact={contact} shopName="Tiệm Thử" locale={locale} />
    </ContactTrackingProvider>,
    { locale },
  );
}
const box = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Your question' });
const events = () => (gtagHost(window).dataLayer ?? []).map((entry) => Array.from<unknown>(entry));
const openedText = () => {
  const [address] = opened.mock.lastCall ?? [];
  return new URL(String(address)).searchParams.get('text');
};

describe('QuestionSlip', () => {
  it('starts with the shop’s name and sends the guest’s own words, line breaks included', async () => {
    const { user } = show(['WHATSAPP', 'ZALO']);
    expect(box().value).toBe('Hi Tiệm Thử, ');
    await user.type(box(), 'can I ride to Huế?{Enter}Two of us & a dog');
    await user.click(screen.getByRole('button', { name: 'Send on WhatsApp' }));
    expect(opened).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/^https:\/\/wa\.me\/84905000111\?text=/),
      '_blank',
      'noopener,noreferrer',
    );
    expect(openedText()).toBe('Hi Tiệm Thử, can I ride to Huế?\nTwo of us & a dog');
  });

  it('opens the chat alone when nothing was written or the box is empty', async () => {
    const { user } = show(['WHATSAPP']);
    await user.click(screen.getByRole('button', { name: 'Send on WhatsApp' }));
    await user.clear(box());
    await user.click(screen.getByRole('button', { name: 'Send on WhatsApp' }));
    expect(opened.mock.calls.map(([address]) => address)).toEqual([
      'https://wa.me/84905000111',
      'https://wa.me/84905000111',
    ]);
  });

  it('is a form that WhatsApp can take without JavaScript', () => {
    const { container } = show(['WHATSAPP']);
    const form = container.querySelector('form');
    expect(form).toHaveAttribute('action', 'https://wa.me/84905000111');
    expect(form).toHaveAttribute('method', 'get');
    expect(form).toHaveAttribute('target', '_blank');
    expect(form).toHaveAttribute('rel', 'noopener noreferrer');
    expect(box()).toHaveAttribute('name', 'text');
    expect(screen.getByRole('button', { name: 'Send on WhatsApp' })).toHaveAttribute(
      'type',
      'submit',
    );
  });

  it('writes on the first app switched on without WhatsApp, a plain link without JavaScript', async () => {
    const { user } = show(['MESSENGER', 'ZALO']);
    const send = screen.getByRole('link', { name: 'Send on Messenger' });
    // The address on the page never holds the words: a tag that reads links could not see them.
    expect(send).toHaveAttribute('href', 'https://m.me/tiemthu.danang');
    await user.type(box(), 'hello');
    await user.click(send);
    expect(openedText()).toBe('Hi Tiệm Thử, hello');
    expect(send).toHaveAttribute('href', 'https://m.me/tiemthu.danang');
  });

  it('hides the box without JavaScript when no form can send it, and only then', () => {
    const { unmount } = show(['MESSENGER']);
    const written = box().closest('[data-needs-script]');
    expect(written).toContainElement(screen.getByText('Your question'));
    expect(written).not.toContainElement(screen.getByRole('link'));
    unmount();
    show(['WHATSAPP']);
    expect(box().closest('[data-needs-script]')).toBeNull();
  });

  it('shows the ID of WeChat without JavaScript, where its button could do nothing', () => {
    const { container } = show(['WECHAT']);
    expect(screen.getByRole('button', { name: 'Chat on WeChat' })).toHaveAttribute(
      'data-needs-script',
    );
    expect(container.querySelector('[data-without-script]')).toHaveTextContent(
      'WeChat ID: tiemthu_dn',
    );
  });

  it('has the styles that tell the two apart', () => {
    const css = readCss(join(import.meta.dirname, 'question-slip.module.css'));
    const [none = ''] = blocks(css, '@media (scripting: none)');
    const rules = none.slice(none.indexOf('{') + 1);
    expect(rulesOf(rules, '.slip [data-needs-script]')).toContain('display: none');
    expect(rulesOf(rules, '.slip [data-without-script]')).toContain('display: block');
    expect(rulesOf(css.replace(none, ''), '.slip [data-without-script]')).toContain(
      'display: none',
    );
  });

  it('keeps what the guest wrote before the page’s scripts were there', async () => {
    const contact = questionContact(siteFixture({ chatChannels: channelsOn('WHATSAPP') }), 'en');
    if (!contact) throw new Error('no contact');
    const page = (
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <QuestionSlip contact={contact} shopName="Tiệm Thử" locale="en" />
      </NextIntlClientProvider>
    );
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(page);
    box().value = 'Hi Tiệm Thử, is it open today?';
    const root = await act(() => hydrateRoot(host, page));
    expect(box().value).toBe('Hi Tiệm Thử, is it open today?');
    act(() => {
      root.unmount();
    });
  });

  it('has no box for an app that takes no words, only its button', () => {
    show(['ZALO']);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Chat on Zalo' })).toHaveAttribute(
      'href',
      'https://zalo.me/0905000111',
    );
  });

  it('opens the sheet of WeChat, which has no address', async () => {
    const { user } = show(['WECHAT']);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Chat on WeChat' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('tiemthu_dn');
    expect(events()).toHaveLength(1);
  });

  it('counts the click as the other chat buttons do, and never the words', async () => {
    const { user } = show(['WHATSAPP']);
    await user.type(box(), 'my secret question');
    await user.click(screen.getByRole('button', { name: 'Send on WhatsApp' }));
    expect(events()).toEqual([
      ['event', 'generate_lead', { method: 'whatsapp', send_to: 'G-TEST1234' }],
    ]);
    expect(JSON.stringify(events())).not.toContain('secret');
  });
});
