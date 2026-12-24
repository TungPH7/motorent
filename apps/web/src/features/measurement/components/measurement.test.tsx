import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSENT_STORAGE_KEY } from '~/lib/measurement/consent';
import { gtagHost } from '~/lib/measurement/gtag';
import { renderWithIntl } from '~/testing/render';
import { Measurement } from './measurement';

const IDS = { ga4Id: 'G-TEST1234', adsId: 'AW-123456789', adsChatLabel: null, adsCallLabel: null };

function dataLayer(): unknown[][] {
  return (gtagHost(window).dataLayer ?? []).map((entry) => Array.from<unknown>(entry));
}

const scripts = () => document.head.querySelectorAll('script[src*="googletagmanager"]');

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
    timeZone: 'Asia/Seoul',
  } as Intl.ResolvedDateTimeFormatOptions);
});

afterEach(() => {
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
  document.head.innerHTML = '';
});

describe('Measurement', () => {
  it('sets up the dataLayer in order: consent defaults, js, then config per id', () => {
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    expect(dataLayer().map((entry) => entry.slice(0, 3).map(String))).toEqual([
      ['consent', 'default', '[object Object]'],
      ['consent', 'default', '[object Object]'],
      ['js', expect.any(String)],
      ['config', 'G-TEST1234', '[object Object]'],
      ['config', 'AW-123456789'],
    ]);
    const [first, second] = dataLayer();
    expect(first?.[2]).toMatchObject({ ad_storage: 'denied', wait_for_update: 500 });
    expect(second?.[2]).toMatchObject({ ad_storage: 'granted' });
    expect(dataLayer()[3]?.[2]).toEqual({ send_page_view: true });
  });

  it('applies a stored choice right after the defaults, before js', () => {
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ choice: 'granted', date: new Date().toISOString() }),
    );
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    expect(dataLayer().map((entry) => entry[0])).toEqual([
      'consent',
      'consent',
      'consent',
      'js',
      'config',
      'config',
    ]);
    expect(dataLayer()[2]?.[1]).toBe('update');
    expect(dataLayer()[2]?.[2]).toMatchObject({ analytics_storage: 'granted' });
  });

  it('configures only the ids that are set, and loads gtag.js with the first one', () => {
    vi.useFakeTimers();
    renderWithIntl(<Measurement ids={{ ...IDS, ga4Id: null }} privacyHref="/en/privacy" />);
    expect(dataLayer().filter((entry) => entry[0] === 'config')).toEqual([
      ['config', 'AW-123456789'],
    ]);
    act(() => {
      window.dispatchEvent(new Event('pointerdown'));
    });
    expect(scripts()[0]?.getAttribute('src')).toContain('id=AW-123456789');
    vi.useRealTimers();
  });

  it('draws nothing and sets nothing up without ids', () => {
    const { container } = renderWithIntl(<Measurement ids={null} privacyHref="/en/privacy" />);
    expect(container).toBeEmptyDOMElement();
    expect(gtagHost(window).dataLayer).toBeUndefined();
  });

  it('shows the banner for a European time zone only after the setup', async () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: 'Europe/Paris',
    } as Intl.ResolvedDateTimeFormatOptions);
    const { user } = renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    await user.click(await screen.findByRole('button', { name: 'Decline' }));
    const last = dataLayer().at(-1);
    expect(last?.[0]).toBe('consent');
    expect(last?.[1]).toBe('update');
    expect(dataLayer().findIndex((entry) => entry[0] === 'config')).toBeLessThan(
      dataLayer().length - 1,
    );
  });
});
