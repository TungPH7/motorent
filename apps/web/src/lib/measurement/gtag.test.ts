import { afterEach, describe, expect, it } from 'vitest';
import { ensureGtagStub } from './gtag-stub';
import { gtagHost, hasAdClickId, trackContact } from './gtag';

const CONFIG = {
  ga4Id: 'G-TEST1234',
  adsId: 'AW-123456789',
  adsChatLabel: 'chatLabel',
  adsCallLabel: 'callLabel',
};

/** What the dataLayer holds, each entry read as an array-like (gtag.js reads `arguments` objects). */
function entries(): unknown[][] {
  return (gtagHost(window).dataLayer ?? []).map((entry) => Array.from<unknown>(entry));
}

afterEach(() => {
  delete gtagHost(window).dataLayer;
  delete gtagHost(window).gtag;
});

describe('ensureGtagStub', () => {
  it('creates a dataLayer and a gtag that pushes its arguments object', () => {
    ensureGtagStub(window);
    gtagHost(window).gtag?.('js', new Date(0));
    const [entry] = gtagHost(window).dataLayer ?? [];
    expect(Object.prototype.toString.call(entry)).toBe('[object Arguments]');
    expect(Array.from(entry ?? [])).toEqual(['js', new Date(0)]);
  });

  it('keeps an existing dataLayer and gtag', () => {
    ensureGtagStub(window);
    const { dataLayer, gtag } = gtagHost(window);
    ensureGtagStub(window);
    expect(gtagHost(window).dataLayer).toBe(dataLayer);
    expect(gtagHost(window).gtag).toBe(gtag);
  });
});

describe('trackContact', () => {
  it('counts a chat click as a lead and an Ads conversion, before gtag.js has loaded', () => {
    ensureGtagStub(window);
    trackContact('WHATSAPP', CONFIG);
    expect(entries()).toEqual([
      ['event', 'generate_lead', { method: 'whatsapp', send_to: 'G-TEST1234' }],
      ['event', 'conversion', { send_to: 'AW-123456789/chatLabel' }],
    ]);
  });

  it('uses the call label for a call', () => {
    ensureGtagStub(window);
    trackContact('call', CONFIG);
    expect(entries()).toEqual([
      ['event', 'generate_lead', { method: 'call', send_to: 'G-TEST1234' }],
      ['event', 'conversion', { send_to: 'AW-123456789/callLabel' }],
    ]);
  });

  it('never says which bike the guest was looking at', () => {
    window.history.replaceState(null, '', '/en/bikes/evo?utm_source=x&bike=43T1-000.01');
    ensureGtagStub(window);
    trackContact('WHATSAPP', CONFIG);
    window.history.replaceState(null, '', '/');
    const page_location = `${window.location.origin}/en/bikes/evo?utm_source=x`;
    expect(entries()).toEqual([
      ['event', 'generate_lead', { method: 'whatsapp', send_to: 'G-TEST1234', page_location }],
      ['event', 'conversion', { send_to: 'AW-123456789/chatLabel', page_location }],
    ]);
  });

  it('sends only the lead without an Ads id or without the matching label', () => {
    ensureGtagStub(window);
    trackContact('ZALO', {
      ga4Id: 'G-TEST1234',
      adsId: null,
      adsChatLabel: null,
      adsCallLabel: null,
    });
    trackContact('call', { ...CONFIG, adsCallLabel: null });
    expect(entries()).toEqual([
      ['event', 'generate_lead', { method: 'zalo', send_to: 'G-TEST1234' }],
      ['event', 'generate_lead', { method: 'call', send_to: 'G-TEST1234' }],
    ]);
  });

  it('sends only the Ads conversion when there is no GA4 id', () => {
    ensureGtagStub(window);
    trackContact('ZALO', { ...CONFIG, ga4Id: null });
    expect(entries()).toEqual([['event', 'conversion', { send_to: 'AW-123456789/chatLabel' }]]);
  });

  it('does nothing when measurement is off or there is no stub', () => {
    ensureGtagStub(window);
    trackContact('call', null);
    expect(entries()).toEqual([]);
    delete gtagHost(window).gtag;
    expect(() => trackContact('call', CONFIG)).not.toThrow();
    expect(entries()).toEqual([]);
  });
});

describe('hasAdClickId', () => {
  it.each(['gclid', 'gbraid', 'wbraid'])('is true for a landing with %s', (name) => {
    expect(hasAdClickId(`https://site.test/en/bikes?utm_source=g&${name}=abc`)).toBe(true);
  });

  it('is false for other landings', () => {
    expect(hasAdClickId('https://site.test/en/bikes?utm_source=newsletter')).toBe(false);
    expect(hasAdClickId('https://site.test/en')).toBe(false);
  });
});
