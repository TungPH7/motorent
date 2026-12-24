import { afterEach, describe, expect, it } from 'vitest';
import { ensureGtagStub } from './gtag-stub';
import { gtagHost, hasAdClickId, trackContact } from './gtag';

const CONFIG = { adsId: 'AW-123456789', adsChatLabel: 'chatLabel', adsCallLabel: 'callLabel' };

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
      ['event', 'generate_lead', { method: 'whatsapp' }],
      ['event', 'conversion', { send_to: 'AW-123456789/chatLabel' }],
    ]);
  });

  it('uses the call label for a call', () => {
    ensureGtagStub(window);
    trackContact('call', CONFIG);
    expect(entries()).toEqual([
      ['event', 'generate_lead', { method: 'call' }],
      ['event', 'conversion', { send_to: 'AW-123456789/callLabel' }],
    ]);
  });

  it('sends only the lead without an Ads id or without the matching label', () => {
    ensureGtagStub(window);
    trackContact('ZALO', { adsId: null, adsChatLabel: null, adsCallLabel: null });
    trackContact('call', { ...CONFIG, adsCallLabel: null });
    expect(entries()).toEqual([
      ['event', 'generate_lead', { method: 'zalo' }],
      ['event', 'generate_lead', { method: 'call' }],
    ]);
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
