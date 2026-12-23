import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ArticleChat } from './article-chat';

describe('ArticleChat', () => {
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
