import { chatLink } from '@motorent/contracts/chat';
import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALL_CHANNELS, channelsOn, HANDLES } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import type { Locale } from '~/config/i18n';
import { ChatDock } from './chat-dock';

// The server component reads the translations of the page's language, as next-intl does.
vi.mock('next-intl/server', async () => {
  const { createTranslator } = await import('next-intl');
  const { MESSAGES: messages } = await import('~/testing/render');
  return {
    getTranslations: ({ locale, namespace }: { locale: Locale; namespace: 'chat' }) =>
      Promise.resolve(createTranslator({ locale, messages: messages[locale], namespace })),
  };
});

/** Renders the dock as the layout does: the server part first, then its client view. */
async function renderDock(
  site: ReturnType<typeof siteFixture>,
  { locale = 'en' }: { locale?: Locale } = {},
) {
  const element = await ChatDock({ site, shopName: 'Tiệm Thử', locale });
  return renderWithIntl(<>{element}</>, { locale });
}

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const site = (overrides: Parameters<typeof siteFixture>[0] = {}) =>
  siteFixture({ chatChannels: ALL_CHANNELS, ...overrides });

describe('ChatDock', () => {
  it('opens and closes the list, with aria-expanded, and Esc returns focus to plus', async () => {
    const { user } = await renderDock(site());
    const plus = screen.getByRole('button', { name: 'More ways to contact us' });
    const list = document.getElementById(plus.getAttribute('aria-controls') ?? '');
    expect(plus).toHaveAttribute('aria-expanded', 'false');
    // Closed, the list is out of reach: no focus, no screen reader.
    expect(list).toHaveAttribute('inert');
    await user.click(plus);
    expect(plus).toHaveAttribute('aria-expanded', 'true');
    expect(list).not.toHaveAttribute('inert');
    expect(screen.getByRole('link', { name: 'Zalo' })).toHaveAttribute(
      'href',
      chatLink('ZALO', HANDLES.ZALO),
    );
    expect(screen.getByRole('link', { name: 'Call us' })).toHaveAttribute(
      'href',
      'tel:+84905000111',
    );
    await user.click(screen.getByRole('link', { name: 'Zalo' }));
    await user.keyboard('{Escape}');
    expect(plus).toHaveAttribute('aria-expanded', 'false');
    expect(plus).toHaveFocus();
  });

  it('closes the list on Esc wherever the focus is (Safari does not focus a clicked button)', async () => {
    const { user } = await renderDock(site());
    const plus = screen.getByRole('button', { name: 'More ways to contact us' });
    await user.click(plus);
    plus.blur();
    await user.keyboard('{Escape}');
    expect(plus).toHaveAttribute('aria-expanded', 'false');
    expect(plus).toHaveFocus();
  });

  it('closes the list on Esc but keeps it while the WeChat sheet takes the Esc', async () => {
    const { user } = await renderDock(site());
    const plus = screen.getByRole('button', { name: 'More ways to contact us' });
    await user.click(plus);
    await user.click(screen.getByRole('button', { name: 'WeChat' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(plus).toHaveAttribute('aria-expanded', 'true');
  });

  it('puts the opened list next in the Tab order after the plus', async () => {
    const { user } = await renderDock(site());
    const plus = screen.getByRole('button', { name: 'More ways to contact us' });
    await user.click(plus);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Zalo' })).toHaveFocus();
  });

  it('closes the list when the dock hides, and keeps it reachable by keyboard', async () => {
    const { user } = await renderDock(site());
    await user.click(screen.getByRole('button', { name: 'More ways to contact us' }));
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 400, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
    const dock = screen.getByRole('complementary', { hidden: true });
    expect(dock).toHaveAttribute('data-hidden', 'true');
    // Hidden by CSS only: a keyboard user tabbing to it brings it back (:focus-visible).
    expect(dock).not.toHaveAttribute('inert');
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 300, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
    expect(dock).toHaveAttribute('data-hidden', 'false');
    expect(screen.getByRole('button', { name: 'More ways to contact us' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('opens the WeChat sheet with the id, and the QR when there is one', async () => {
    const { user, unmount } = await renderDock(
      site({ wechatQrUrl: 'https://photos.test/public/shop/shop/qr.jpg' }),
      {
        locale: 'zh',
      },
    );
    await user.click(screen.getByRole('button', { name: '微信' }));
    const sheet = screen.getByRole('dialog');
    expect(sheet).toHaveTextContent(HANDLES.WECHAT);
    // Outside the dock, so the dock hiding on scroll never takes the sheet's taps away.
    expect(screen.getByRole('complementary')).not.toContainElement(sheet);
    // Served by the site itself (/photos), as the CSP allows no outside image.
    expect(within(sheet).getByRole('img')).toHaveAttribute('src', '/photos/shop/shop/qr.jpg');
    unmount();
    await renderDock(site(), { locale: 'zh' });
    await user.click(screen.getByRole('button', { name: '微信' }));
    expect(within(screen.getByRole('dialog')).queryByRole('img')).not.toBeInTheDocument();
  });

  it('names the bike in the ready message on a model page', async () => {
    const element = await ChatDock({
      site: site(),
      shopName: 'x',
      locale: 'en',
      bikeName: 'Honda Lead',
    });
    renderWithIntl(<>{element}</>);
    expect(screen.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
      'href',
      chatLink('WHATSAPP', HANDLES.WHATSAPP, "Hello! I'd like to rent the Honda Lead."),
    );
  });

  it("puts the ready message of the page's language in each link", async () => {
    await renderDock(site(), { locale: 'fr' });
    expect(screen.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
      'href',
      chatLink('WHATSAPP', HANDLES.WHATSAPP, MESSAGES.fr.chat.prefill),
    );
  });

  it('shows nothing without a chat app or a phone, and a lone call button with only a phone', async () => {
    expect(
      await ChatDock({ site: site({ chatChannels: [], phone: '' }), shopName: 'x', locale: 'en' }),
    ).toBeNull();
    await renderDock(site({ chatChannels: [] }));
    expect(screen.getByRole('link', { name: 'Call us' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'More ways to contact us' }),
    ).not.toBeInTheDocument();
  });

  it('has no plus with only the two main apps and no phone', async () => {
    await renderDock(site({ chatChannels: channelsOn('WHATSAPP', 'MESSENGER'), phone: '' }));
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
