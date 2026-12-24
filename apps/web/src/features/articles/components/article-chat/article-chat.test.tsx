import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { ensureGtagStub } from '~/lib/measurement/gtag-stub';
import { gtagHost } from '~/lib/measurement/gtag';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ArticleChat } from './article-chat';

afterEach(() => {
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
});

describe('ArticleChat', () => {
  it('counts a click on a chat button as a lead with its app', async () => {
    ensureGtagStub(window);
    const { user } = renderWithIntl(
      <ContactTrackingProvider
        config={{ ga4Id: 'G-TEST1234', adsId: null, adsChatLabel: null, adsCallLabel: null }}
      >
        <ArticleChat
          site={siteFixture({ chatChannels: [{ app: 'WHATSAPP', handle: '84905000111' }] })}
          locale="en"
        />
      </ContactTrackingProvider>,
    );
    await user.click(screen.getByRole('link', { name: 'WhatsApp' }));
    const [entry] = gtagHost(window).dataLayer ?? [];
    expect(Array.from<unknown>(entry ?? [])).toEqual([
      'event',
      'generate_lead',
      { method: 'whatsapp', send_to: 'G-TEST1234' },
    ]);
  });

  it('shows the apps that are on as links in a new tab, in a labelled group', () => {
    renderWithIntl(
      <ArticleChat
        site={siteFixture({
          chatChannels: [
            { app: 'WHATSAPP', handle: '84905000111' },
            { app: 'MESSENGER', handle: 'tiemthu' },
          ],
        })}
        locale="en"
      />,
    );
    const group = screen.getByRole('group', { name: 'Chat with the shop' });
    const whatsapp = within(group).getByRole('link', { name: 'WhatsApp' });
    expect(whatsapp.getAttribute('href')).toContain('wa.me/84905000111');
    expect(whatsapp).toHaveAttribute('target', '_blank');
    expect(whatsapp).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(group).getByRole('link', { name: 'Messenger' })).toBeInTheDocument();
  });

  it('draws nothing when every app is off', () => {
    const { container } = renderWithIntl(<ArticleChat site={siteFixture()} locale="en" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows WeChat as its ID, never as an empty link', () => {
    renderWithIntl(
      <ArticleChat
        site={siteFixture({
          chatChannels: [
            { app: 'WHATSAPP', handle: '84905000111' },
            { app: 'WECHAT', handle: 'tiemthu' },
          ],
          secondApps: { ...siteFixture().secondApps, zh: 'WECHAT' },
        })}
        locale="zh"
      />,
      { locale: 'zh' },
    );
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByText(/tiemthu/)).toBeInTheDocument();
  });
});
