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
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
  document.head.innerHTML = '';
});

describe('Measurement', () => {
  it('sets up the dataLayer in order: consent defaults, redaction, js, config per id', () => {
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    expect(dataLayer().map((entry) => entry.slice(0, 3).map(String))).toEqual([
      ['consent', 'default', '[object Object]'],
      ['consent', 'default', '[object Object]'],
      ['set', 'ads_data_redaction', 'true'],
      ['js', expect.any(String)],
      ['config', 'G-TEST1234', '[object Object]'],
      ['event', 'page_view', '[object Object]'],
      ['config', 'AW-123456789', '[object Object]'],
    ]);
    const [first, second] = dataLayer();
    expect(first?.[2]).toMatchObject({ ad_storage: 'denied', wait_for_update: 500 });
    expect(second?.[2]).toMatchObject({ ad_storage: 'granted' });
    const landing = window.location.href;
    expect(dataLayer()[4]?.[2]).toEqual({ send_page_view: false });
    expect(dataLayer()[5]?.[2]).toEqual({ send_to: 'G-TEST1234', page_location: landing });
    expect(dataLayer()[6]?.[2]).toEqual({ page_location: landing });
  });

  it('keeps the bike a guest opened out of the landing address, and the ad’s own words in', () => {
    window.history.replaceState(null, '', '/en/bikes/evo?bike=43T1-000.01&utm_source=g');
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    const page_location = `${window.location.origin}/en/bikes/evo?utm_source=g`;
    expect(dataLayer()[5]?.[2]).toEqual({ send_to: 'G-TEST1234', page_location });
    expect(dataLayer()[6]?.[2]).toEqual({ page_location });
    window.history.replaceState(null, '', '/');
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
      'set',
      'js',
      'config',
      'event',
      'config',
    ]);
    expect(dataLayer()[2]?.[1]).toBe('update');
    expect(dataLayer()[2]?.[2]).toMatchObject({ analytics_storage: 'granted' });
  });

  it('configures only the ids that are set, and loads gtag.js with the first one', () => {
    vi.useFakeTimers();
    renderWithIntl(<Measurement ids={{ ...IDS, ga4Id: null }} privacyHref="/en/privacy" />);
    expect(dataLayer().filter((entry) => entry[0] === 'config')).toEqual([
      ['config', 'AW-123456789', { page_location: window.location.href }],
    ]);
    act(() => {
      window.dispatchEvent(new Event('pointerdown'));
    });
    expect(scripts()[0]?.getAttribute('src')).toContain('id=AW-123456789');
  });

  it('sends no page view without a GA4 id', () => {
    renderWithIntl(<Measurement ids={{ ...IDS, ga4Id: null }} privacyHref="/en/privacy" />);
    expect(dataLayer().some((entry) => entry[0] === 'event')).toBe(false);
  });

  it('redacts ad click ids before js and any config', () => {
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    const names = dataLayer().map((entry) => entry[0]);
    expect(dataLayer()[2]).toEqual(['set', 'ads_data_redaction', true]);
    expect(names.indexOf('set')).toBeLessThan(names.indexOf('js'));
    expect(names.indexOf('set')).toBeLessThan(names.indexOf('config'));
  });

  it('draws nothing and sets nothing up without ids', () => {
    const { container } = renderWithIntl(<Measurement ids={null} privacyHref="/en/privacy" />);
    expect(container).toBeEmptyDOMElement();
    expect(gtagHost(window).dataLayer).toBeUndefined();
  });

  it('keeps the landing address on the first page view and the Ads config when the page moved on before gtag.js ran', () => {
    window.history.replaceState(null, '', '/en/bikes?utm_source=g');
    const landing = window.location.href;
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    window.history.pushState(null, '', '/en/prices');
    expect(dataLayer().filter((entry) => entry[0] === 'config')).toEqual([
      ['config', 'G-TEST1234', { send_page_view: false }],
      ['config', 'AW-123456789', { page_location: landing }],
    ]);
    expect(dataLayer().filter((entry) => entry[0] === 'event')).toEqual([
      ['event', 'page_view', { send_to: 'G-TEST1234', page_location: landing }],
    ]);
  });

  it('loads gtag.js at once for a landing with an ad click id', () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', '/en?gclid=abc');
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    expect(scripts()).toHaveLength(1);
  });

  it('waits for an interaction or the idle time on any other landing', () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', '/en?utm_source=g');
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    expect(scripts()).toHaveLength(0);
  });

  it('does not queue the setup twice when it mounts again', () => {
    const first = renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    const count = dataLayer().length;
    first.unmount();
    renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    expect(dataLayer()).toHaveLength(count);
  });

  it('shows the banner for a European time zone only after the setup', async () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: 'Europe/Paris',
    } as Intl.ResolvedDateTimeFormatOptions);
    const { user } = renderWithIntl(<Measurement ids={IDS} privacyHref="/en/privacy" />);
    const decline = await screen.findByRole('button', { name: 'Decline' });
    // The banner is there only once the tag is set up: its click lands after the last config.
    expect(dataLayer().map((entry) => entry[0])).toEqual([
      'consent',
      'consent',
      'set',
      'js',
      'config',
      'event',
      'config',
    ]);
    await user.click(decline);
    const last = dataLayer().at(-1);
    expect(last?.[0]).toBe('consent');
    expect(last?.[1]).toBe('update');
    expect(dataLayer().findIndex((entry) => entry[0] === 'config')).toBeLessThan(
      dataLayer().length - 1,
    );
  });
});
