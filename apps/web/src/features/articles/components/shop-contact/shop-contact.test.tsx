import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ShopContact } from './shop-contact';

describe('ShopContact', () => {
  it('shows the address with a map link in a new tab, the phone and the email', () => {
    renderWithIntl(<ShopContact site={siteFixture()} locale="en" />);
    expect(screen.getByText('1 Bạch Đằng, Hải Châu, Đà Nẵng')).toBeInTheDocument();
    const map = screen.getByRole('link', { name: 'Open in Google Maps' });
    expect(map).toHaveAttribute('target', '_blank');
    expect(map).toHaveAttribute('rel', 'noopener noreferrer');
    expect(map.getAttribute('href')).toContain(encodeURIComponent('1 Bạch Đằng'));
    expect(screen.getByRole('link', { name: '+84 905 000 111' })).toHaveAttribute(
      'href',
      'tel:+84905000111',
    );
    expect(screen.getByRole('link', { name: 'hello@example.com' })).toHaveAttribute(
      'href',
      'mailto:hello@example.com',
    );
    expect(screen.getByText('Sunday').nextSibling).toHaveTextContent('Closed');
  });

  it('leaves out the email and the hours the shop has not set', () => {
    renderWithIntl(
      <ShopContact site={siteFixture({ email: '', openingHours: null })} locale="en" />,
    );
    expect(screen.queryByText('Email')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Opening hours' })).not.toBeInTheDocument();
    expect(screen.getByText('Phone')).toBeInTheDocument();
  });

  it('lists the chat apps that are on as plain links, WeChat as its ID', () => {
    renderWithIntl(
      <ShopContact
        site={siteFixture({
          chatChannels: [
            { app: 'WHATSAPP', handle: '84905000111' },
            { app: 'ZALO', handle: '0905000111' },
            { app: 'WECHAT', handle: 'tiemthu' },
          ],
        })}
        locale="en"
      />,
    );
    expect(screen.getByRole('heading', { name: 'Chat with us' })).toBeInTheDocument();
    const whatsapp = screen.getByRole('link', { name: 'WhatsApp' });
    expect(whatsapp.getAttribute('href')).toContain('wa.me/84905000111');
    expect(screen.getByRole('link', { name: 'Zalo' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'WeChat' })).not.toBeInTheDocument();
    expect(screen.getByText('WeChat ID: tiemthu')).toBeInTheDocument();
  });

  it('has no chat section when no app is on', () => {
    renderWithIntl(<ShopContact site={siteFixture()} locale="en" />);
    expect(screen.queryByRole('heading', { name: 'Chat with us' })).not.toBeInTheDocument();
  });
});
