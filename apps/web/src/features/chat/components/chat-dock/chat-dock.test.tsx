import { chatLink } from '@motorent/contracts/chat';
import { act, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAT_APP_ICON_PATHS, PHONE_ICON_PATH } from '~/lib/chat/app-icons';
import { CHAT_MARKS_URL } from '~/lib/chat/chat-marks';
import { ALL_CHANNELS, channelsOn, HANDLES } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import type { Locale } from '~/config/i18n';
import { ChatDock } from './chat-dock';
import type { ChatDockViewProps } from './chat-dock-view';

// The server component reads the translations of the page's language, as next-intl does.
vi.mock('next-intl/server', async () => {
  const { createTranslator } = await import('next-intl');
  const { MESSAGES: messages } = await import('~/testing/render');
  return {
    getTranslations: ({ locale, namespace }: { locale: Locale; namespace: 'chat' }) =>
      Promise.resolve(createTranslator({ locale, messages: messages[locale], namespace })),
  };
});

// The query as Next gives it to the client: what the address says.
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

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

  describe('on the page of a model whose bikes the api lists', () => {
    const BLACK = 'Hi! I’d like to rent the black Honda Lead (2023), plate 43T1-000.03.';
    const dockAt = async (query: string) => {
      window.history.replaceState(null, '', `/${query}`);
      const element = await ChatDock({
        site: site(),
        shopName: 'x',
        locale: 'en',
        bikeName: 'Honda Lead',
        bikeMessages: { '43T1-000.03': BLACK },
      });
      return <>{element}</>;
    };
    const model = "Hello! I'd like to rent the Honda Lead.";
    afterEach(() => window.history.replaceState(null, '', '/'));

    it('asks for the bike in the address, in every app that takes a message', async () => {
      const { user } = renderWithIntl(await dockAt('?bike=43T1-000.03'));
      const link = (name: string) => screen.getByRole('link', { name });
      expect(link('WhatsApp')).toHaveAttribute(
        'href',
        chatLink('WHATSAPP', HANDLES.WHATSAPP, BLACK),
      );
      expect(link('Messenger')).toHaveAttribute(
        'href',
        chatLink('MESSENGER', HANDLES.MESSENGER, BLACK),
      );
      await user.click(screen.getByRole('button', { name: 'More ways to contact us' }));
      expect(link('LINE')).toHaveAttribute('href', chatLink('LINE', HANDLES.LINE, BLACK));
      expect(link('Zalo')).toHaveAttribute('href', chatLink('ZALO', HANDLES.ZALO));
    });

    it.each(['', '?bike=43T1-999.99', '?bike=constructor'])(
      'names the model alone at "%s", which is none of its bikes',
      async (query) => {
        renderWithIntl(await dockAt(query));
        expect(screen.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
          'href',
          chatLink('WHATSAPP', HANDLES.WHATSAPP, model),
        );
      },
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

/** The props the server part hands to the client view: what the page's payload carries. */
async function viewProps(...args: Parameters<typeof ChatDock>): Promise<ChatDockViewProps> {
  const element = (await ChatDock(...args)) as ReactElement<ChatDockViewProps> | null;
  if (element === null) throw new Error('No dock.');
  return element.props;
}

describe("ChatDock's props for the client", () => {
  it('hands every dock of a page the same buttons, so the payload carries them once', async () => {
    // A page renders two docks: its own, and the one of the not-found page that Next sends along.
    const shop = site();
    const page = await viewProps({ site: shop, shopName: 'Tiệm Thử', locale: 'en' });
    const notFound = await viewProps({ site: shop, shopName: 'Tiệm Thử', locale: 'en' });
    expect(notFound.buttons).toBe(page.buttons);
  });

  it("keeps the marks' drawings out of the props, so out of the page's payload", async () => {
    const props = JSON.stringify(
      await viewProps({ site: site(), shopName: 'Tiệm Thử', locale: 'en' }),
    );
    for (const path of [...Object.values(CHAT_APP_ICON_PATHS), PHONE_ICON_PATH]) {
      expect(props).not.toContain(path);
    }
  });

  it("points each mark at the site's sprite, the call button's too", async () => {
    await renderDock(site());
    const use = (name: string) => screen.getByRole('link', { name }).querySelector('use');
    expect(use('WhatsApp')).toHaveAttribute('href', `${CHAT_MARKS_URL}#WHATSAPP`);
    expect(use('Messenger')).toHaveAttribute('href', `${CHAT_MARKS_URL}#MESSENGER`);
    expect(use('Call us')).toHaveAttribute('href', `${CHAT_MARKS_URL}#CALL`);
    expect(screen.getByRole('button', { name: 'WeChat' }).querySelector('use')).toHaveAttribute(
      'href',
      `${CHAT_MARKS_URL}#WECHAT`,
    );
  });

  it('works the buttons out again from a new answer of the api', async () => {
    const before = await viewProps({ site: site(), shopName: 'Tiệm Thử', locale: 'en' });
    const after = await viewProps({
      site: site({ chatChannels: channelsOn('WHATSAPP', 'ZALO') }),
      shopName: 'Tiệm Thử',
      locale: 'en',
    });
    expect(after.buttons.more).not.toEqual(before.buttons.more);
  });

  it('leaves giveWayTo out when no element is named, instead of sending it as undefined', async () => {
    expect(
      await viewProps({ site: site(), shopName: 'Tiệm Thử', locale: 'en' }),
    ).not.toHaveProperty('giveWayTo');
  });
});

describe('ChatDock giving way to the home hero', () => {
  const HERO_ID = 'home-hero';
  let observers: {
    callback: IntersectionObserverCallback;
    options: IntersectionObserverInit | undefined;
    targets: Element[];
  }[] = [];

  class FakeObserver {
    private readonly record: (typeof observers)[number];
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.record = { callback, options, targets: [] };
      observers.push(this.record);
    }
    observe(target: Element) {
      this.record.targets.push(target);
    }
    disconnect() {
      this.record.targets = [];
    }
    unobserve() {}
    takeRecords() {
      return [];
    }
  }

  /** The hero scrolls into or out of the screen. */
  const heroOnScreen = (isIntersecting: boolean) =>
    act(() => {
      for (const { callback, targets } of observers) {
        if (targets.length === 0) continue;
        callback(
          targets.map((target) => ({ isIntersecting, target }) as IntersectionObserverEntry),
          {} as IntersectionObserver,
        );
      }
    });

  async function renderHomeDock() {
    const element = await ChatDock({
      site: site(),
      shopName: 'Tiệm Thử',
      locale: 'en',
      giveWayTo: HERO_ID,
    });
    return renderWithIntl(
      <>
        <section id={HERO_ID} />
        {element}
      </>,
    );
  }

  beforeEach(() => {
    observers = [];
    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });

  it('starts hidden in the server HTML, so it never flashes before the page hydrates', async () => {
    const element = await ChatDock({
      site: site(),
      shopName: 'Tiệm Thử',
      locale: 'en',
      giveWayTo: HERO_ID,
    });
    const html = renderToString(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        {element}
      </NextIntlClientProvider>,
    );
    expect(html).toMatch(/<aside[^>]*data-hidden="true"/);
  });

  it('with giveWayTo it starts hidden and shows when the element leaves the viewport', async () => {
    await renderHomeDock();
    const dock = screen.getByRole('complementary', { hidden: true });
    expect(dock).toHaveAttribute('data-hidden', 'true');
    expect(observers).toHaveLength(1);
    expect(observers[0]?.options).toEqual({ threshold: 0 });
    expect(observers[0]?.targets).toEqual([document.getElementById(HERO_ID)]);
    heroOnScreen(true);
    expect(dock).toHaveAttribute('data-hidden', 'true');
    heroOnScreen(false);
    expect(dock).toHaveAttribute('data-hidden', 'false');
  });

  it('keeps its first button on a phone while the element is on screen, unless scrolled away', async () => {
    await renderHomeDock();
    const dock = screen.getByRole('complementary', { hidden: true });
    // The stylesheet shows the last child alone, on a phone, while this is set.
    expect(dock).toHaveAttribute('data-giving-way', 'true');
    expect(dock.lastElementChild).toHaveAccessibleName('WhatsApp');
    expect(dock.querySelectorAll('use[href$="#BUBBLE"]')).toHaveLength(1);
    expect(dock.lastElementChild?.querySelector('use[href$="#BUBBLE"]')).not.toBeNull();
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 200, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
    expect(dock).not.toHaveAttribute('data-giving-way');
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
    expect(dock).toHaveAttribute('data-giving-way', 'true');
    heroOnScreen(false);
    expect(dock).not.toHaveAttribute('data-giving-way');
  });

  it('leaves no button over an element with a chat button of its own', async () => {
    const element = await ChatDock({
      site: site(),
      shopName: 'Tiệm Thử',
      locale: 'en',
      giveWayTo: HERO_ID,
      leaveNone: true,
    });
    renderWithIntl(
      <>
        <section id={HERO_ID} />
        {element}
      </>,
    );
    const dock = screen.getByRole('complementary', { hidden: true });
    expect(dock).toHaveAttribute('data-hidden', 'true');
    expect(dock).not.toHaveAttribute('data-giving-way');
    expect(dock.querySelector('use[href$="#BUBBLE"]')).toBeNull();
    heroOnScreen(false);
    expect(dock).toHaveAttribute('data-hidden', 'false');
  });

  it('hides again when the element returns', async () => {
    await renderHomeDock();
    const dock = screen.getByRole('complementary', { hidden: true });
    heroOnScreen(false);
    expect(dock).toHaveAttribute('data-hidden', 'false');
    heroOnScreen(true);
    expect(dock).toHaveAttribute('data-hidden', 'true');
  });

  it('without IntersectionObserver it is shown', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    await renderHomeDock();
    expect(screen.getByRole('complementary')).toHaveAttribute('data-hidden', 'false');
  });

  it('is shown when the page has no such element', async () => {
    const element = await ChatDock({
      site: site(),
      shopName: 'Tiệm Thử',
      locale: 'en',
      giveWayTo: 'nowhere',
    });
    renderWithIntl(<>{element}</>);
    expect(screen.getByRole('complementary')).toHaveAttribute('data-hidden', 'false');
  });

  it('still hides while the guest scrolls down once the hero is gone', async () => {
    await renderHomeDock();
    const dock = screen.getByRole('complementary', { hidden: true });
    heroOnScreen(false);
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 900, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
    expect(dock).toHaveAttribute('data-hidden', 'true');
  });

  it('does not watch anything without giveWayTo', async () => {
    await renderDock(site());
    expect(observers).toHaveLength(0);
    const dock = screen.getByRole('complementary');
    expect(dock).toHaveAttribute('data-hidden', 'false');
    expect(dock).not.toHaveAttribute('data-giving-way');
    expect(dock.querySelector('use[href$="#BUBBLE"]')).toBeNull();
  });
});
