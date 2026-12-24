import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { PrivacyPage } from './privacy-page';

describe('PrivacyPage', () => {
  it('names the shop and how to reach it, from the api', () => {
    renderWithIntl(<PrivacyPage site={siteFixture()} locale="en" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeInTheDocument();
    expect(screen.getByText(/Tiệm Thử runs this site/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'hello@example.com' })).toHaveAttribute(
      'href',
      'mailto:hello@example.com',
    );
    expect(screen.getByRole('link', { name: '+84 905 000 111' })).toHaveAttribute(
      'href',
      'tel:+84905000111',
    );
  });

  it('says the theme choice stays in the browser and chat apps have their own policies', () => {
    renderWithIntl(<PrivacyPage site={siteFixture()} locale="en" />);
    expect(screen.getByText(/your browser remembers it on your device/)).toBeInTheDocument();
    expect(screen.getByText(/under that app’s own privacy policy/)).toBeInTheDocument();
    expect(screen.getByText(/Last updated/)).toBeInTheDocument();
  });
});

describe('PrivacyPage measurement section', () => {
  it('explains measurement and cookies in English', () => {
    renderWithIntl(<PrivacyPage site={siteFixture()} locale="en" />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Measurement and cookies' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Google Analytics 4 and Google Ads/)).toBeInTheDocument();
    expect(
      screen.getByText(/never sends your name, phone number or chat messages/),
    ).toBeInTheDocument();
  });

  it('explains measurement and cookies in Vietnamese', () => {
    renderWithIntl(<PrivacyPage site={siteFixture()} locale="vi" />, { locale: 'vi' });
    expect(
      screen.getByRole('heading', { level: 2, name: 'Đo lường và cookie' }),
    ).toBeInTheDocument();
  });
});
