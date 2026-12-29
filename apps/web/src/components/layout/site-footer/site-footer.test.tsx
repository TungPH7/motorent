import type { SitePage } from '@motorent/contracts/articles';
import { chatLink } from '@motorent/contracts/chat';
import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { ALL_CHANNELS, channelsOn, HANDLES } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { SiteFooter, type SiteFooterProps } from './site-footer';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const ALL_PAGES: readonly SitePage[] = ['ABOUT', 'CONTACT', 'FAQ', 'TERMS', 'PRIVACY'];

function renderFooter(props: Partial<SiteFooterProps> = {}, locale: Locale = 'en') {
  return renderWithIntl(
    <SiteFooter site={siteFixture()} year={2026} livePages={[]} showGuides={false} {...props} />,
    { locale },
  );
}

const names = (elements: HTMLElement[]) => elements.map((element) => element.textContent);
const nav = () => screen.getByRole('navigation', { name: 'Footer' });
/** The last line: the year, then the pages and the cookie settings. */
const lastLine = () => screen.getByRole('list', { name: 'About this site' });

describe('SiteFooter', () => {
  it("shows the shop's name, what it is, and the main pages", () => {
    renderFooter({ showGuides: true, livePages: ['FAQ'] });
    expect(screen.getByText('Tiệm Thử')).toBeInTheDocument();
    expect(screen.getByText('Motorbike rental in Da Nang')).toBeInTheDocument();
    const links = within(nav()).getAllByRole('link');
    expect(names(links)).toEqual(['Bikes', 'Prices', 'Travel guide', 'FAQ']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/bikes',
      '/prices',
      '/guides',
      '/faq',
    ]);
  });

  it('leaves out the guides and the questions while none is live', () => {
    renderFooter();
    expect(names(within(nav()).getAllByRole('link'))).toEqual(['Bikes', 'Prices']);
  });

  it('chats on the first app of the language, by its own name', () => {
    renderFooter({ site: siteFixture({ chatChannels: ALL_CHANNELS }) });
    const link = screen.getByRole('link', { name: 'Chat on WhatsApp' });
    expect(link).toHaveAttribute(
      'href',
      chatLink('WHATSAPP', HANDLES.WHATSAPP, MESSAGES.en.chat.prefill),
    );
    expect(link).toHaveAttribute('data-app', 'WHATSAPP');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('names the app that is on when WhatsApp is off', () => {
    renderFooter({ site: siteFixture({ chatChannels: channelsOn('ZALO') }) });
    expect(screen.getByRole('link', { name: 'Chat on Zalo' })).toHaveAttribute('data-app', 'ZALO');
  });

  it('opens the WeChat sheet, which has no link', async () => {
    const { user } = renderFooter(
      { site: siteFixture({ chatChannels: channelsOn('WECHAT') }) },
      'zh',
    );
    await user.click(screen.getByRole('button', { name: '用微信聊天' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(HANDLES.WECHAT);
  });

  it('has no chat button without a chat app', () => {
    renderFooter({ site: siteFixture({ chatChannels: [] }) });
    expect(screen.queryByRole('link', { name: /^Chat on/ })).not.toBeInTheDocument();
  });

  it('ends with the year, Privacy, the other live pages, then the cookie settings', () => {
    renderFooter({ livePages: ALL_PAGES, showCookieSettings: true });
    expect(names(within(lastLine()).getAllByRole('listitem'))).toEqual([
      '© 2026 Tiệm Thử',
      'Privacy',
      'About',
      'Contact',
      'Terms',
      'Cookie settings',
    ]);
    expect(within(lastLine()).getByRole('link', { name: 'About' })).toHaveAttribute(
      'href',
      '/about',
    );
  });

  it('links Privacy even when no page is live, and offers no cookie settings unmeasured', () => {
    renderFooter();
    expect(names(within(lastLine()).getAllByRole('listitem'))).toEqual([
      '© 2026 Tiệm Thử',
      'Privacy',
    ]);
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
    expect(screen.queryByRole('button', { name: 'Cookie settings' })).not.toBeInTheDocument();
  });

  it('holds the language picker', () => {
    const { container } = renderFooter();
    expect(container.querySelector('details summary')).toHaveTextContent('EN · Language');
  });

  it("leaves the shop's address, phone and hours to the contact page", () => {
    renderFooter();
    expect(screen.queryByRole('link', { name: '+84 905 000 111' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('is never what the browser keeps still while the page grows above it', () => {
    const { container } = renderFooter();
    // In the HTML itself: WebKit keeps the anchor it chose before a later rule (home-story.spec.ts).
    expect(container.querySelector('footer')).toHaveStyle({ overflowAnchor: 'none' });
  });
});
