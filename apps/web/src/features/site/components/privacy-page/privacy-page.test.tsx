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

  it('writes the day of the last change the day first, as the drawings do', () => {
    renderWithIntl(<PrivacyPage site={siteFixture()} locale="en" />);
    expect(screen.getByText(/Last updated/)).toHaveTextContent(/ \d{1,2} [A-Z][a-z]+ \d{4}$/);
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

describe('PrivacyPage maps and videos section', () => {
  it.each([
    ['en', 'Maps and videos'],
    ['vi', 'Bản đồ và video'],
    ['ko', '지도와 동영상'],
    ['zh', '地图与视频'],
    ['ja', '地図と動画'],
    ['fr', 'Cartes et vidéos'],
  ] as const)(
    'tells a guest in %s that Google maps and YouTube videos are embedded',
    (locale, name) => {
      renderWithIntl(<PrivacyPage site={siteFixture()} locale={locale} />, { locale });
      const section = screen.getByRole('region', { name });
      expect(section).toHaveTextContent(/Google/);
      expect(section).toHaveTextContent(/YouTube/);
      expect(section).toHaveTextContent(/IP/);
    },
  );
});
