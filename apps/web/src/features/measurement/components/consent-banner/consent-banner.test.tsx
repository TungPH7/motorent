import { readFileSync } from 'node:fs';
import { act, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONSENT_REOPEN_EVENT,
  CONSENT_STORAGE_KEY,
  type WindowWithGtag,
} from '~/lib/measurement/consent';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { ConsentBanner } from './consent-banner';

const gtag = vi.fn();

function setTimeZone(timeZone: string) {
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
    timeZone,
  } as Intl.ResolvedDateTimeFormatOptions);
}

function renderBanner(locale: 'en' | 'vi' = 'en') {
  return renderWithIntl(<ConsentBanner privacyHref={`/${locale}/privacy`} />, { locale });
}

beforeEach(() => {
  window.localStorage.clear();
  gtag.mockReset();
  (window as WindowWithGtag).gtag = gtag;
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as WindowWithGtag).gtag;
});

describe('ConsentBanner', () => {
  it('shows in a European time zone when nothing is chosen', async () => {
    setTimeZone('Europe/Paris');
    renderBanner();
    const region = await screen.findByRole('region', { name: 'Cookies' });
    expect(region).toHaveTextContent(
      'We use Google cookies to measure visits and ad performance. Do you agree?',
    );
    expect(screen.getByRole('button', { name: 'Accept' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Decline' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute(
      'href',
      '/en/privacy',
    );
  });

  it('speaks Vietnamese', async () => {
    setTimeZone('Europe/Paris');
    renderBanner('vi');
    expect(await screen.findByRole('button', { name: 'Từ chối' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Chính sách bảo mật' })).toBeInTheDocument();
  });

  it('stays away from other time zones', () => {
    setTimeZone('Asia/Seoul');
    renderBanner();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('stays away once a choice is stored, and does not touch gtag', () => {
    setTimeZone('Europe/Paris');
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ choice: 'granted', date: new Date().toISOString() }),
    );
    renderBanner();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(gtag).not.toHaveBeenCalled();
  });

  it('asks again when the stored choice is older than 180 days', async () => {
    setTimeZone('Europe/Paris');
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ choice: 'granted', date: '2020-01-01T00:00:00.000Z' }),
    );
    renderBanner();
    expect(await screen.findByRole('region')).toBeInTheDocument();
  });

  it('survives a blocked localStorage', async () => {
    setTimeZone('Europe/Paris');
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    const { user } = renderBanner();
    await user.click(await screen.findByRole('button', { name: 'Decline' }));
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('renders nothing on the server', () => {
    setTimeZone('Europe/Paris');
    const html = renderToString(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <ConsentBanner privacyHref="/en/privacy" />
      </NextIntlClientProvider>,
    );
    expect(html).toBe('');
  });

  it('keeps the banner clear of the chat dock column on phones', () => {
    const css = readFileSync(`${import.meta.dirname}/consent-banner.module.css`, 'utf8');
    expect(css).toContain(
      'inset-inline-end: calc(var(--space-16) + var(--size-chat) + var(--space-12));',
    );
  });

  it('records a refusal: gtag update, localStorage, banner gone', async () => {
    setTimeZone('Europe/Paris');
    const { user } = renderBanner();
    await user.click(await screen.findByRole('button', { name: 'Decline' }));
    expect(gtag).toHaveBeenCalledWith('consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
    expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? '')).toMatchObject({
      choice: 'denied',
    });
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('works from the keyboard: Tab, then Enter', async () => {
    setTimeZone('Europe/Paris');
    const { user } = renderBanner();
    await screen.findByRole('region');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Accept' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(gtag).toHaveBeenCalledWith(
      'consent',
      'update',
      expect.objectContaining({ ad_storage: 'granted' }),
    );
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('opens again on the reopen event in any time zone, focuses it, and gives focus back', async () => {
    setTimeZone('Asia/Seoul');
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ choice: 'denied', date: new Date().toISOString() }),
    );
    const { user } = renderWithIntl(
      <>
        <button type="button">Cookie settings</button>
        <ConsentBanner privacyHref="/en/privacy" />
      </>,
    );
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    const opener = screen.getByRole('button', { name: 'Cookie settings' });
    opener.focus();
    act(() => {
      window.dispatchEvent(new Event(CONSENT_REOPEN_EVENT));
    });
    const region = await screen.findByRole('region', { name: 'Cookies' });
    expect(region).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Accept' }));
    expect(opener).toHaveFocus();
  });

  it('works without a gtag function', async () => {
    setTimeZone('Europe/Paris');
    delete (window as WindowWithGtag).gtag;
    const { user } = renderBanner();
    await user.click(await screen.findByRole('button', { name: 'Accept' }));
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
