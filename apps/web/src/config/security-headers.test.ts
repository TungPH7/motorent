// @vitest-environment node
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';
import { STATIC_SECURITY_HEADERS, securityHeaders } from './security-headers';

const csp = (options: Parameters<typeof securityHeaders>[0]) =>
  securityHeaders(options)['Content-Security-Policy'] ?? '';

describe('securityHeaders', () => {
  it('sends the CSP, frame-ancestors none, and upgrade-insecure-requests only in production', () => {
    const production = csp({ https: true, dev: false });
    expect(production).toContain("default-src 'self'");
    expect(production).toContain("frame-ancestors 'none'");
    expect(production).toContain("object-src 'none'");
    // Photos come through the site itself (/photos, /_next/image).
    expect(production).toContain("img-src 'self' data: https://");
    expect(production).toContain('upgrade-insecure-requests');
    expect(production).not.toContain('unsafe-eval');
    // A production build served over plain http (the local stack): WebKit would fail every request.
    expect(csp({ https: false, dev: false })).not.toContain('upgrade-insecure-requests');
    expect(csp({ https: false, dev: true })).toContain("'unsafe-eval'");
  });

  it("lets Google's tag load, send its data and frame its pages: these origins and no others", () => {
    const policy = csp({ https: true, dev: false });
    const sources = (name: string) =>
      (policy.split('; ').find((part) => part.startsWith(`${name} `)) ?? '')
        .split(' ')
        .slice(1)
        .filter((source) => source.startsWith('https://'));
    expect(sources('script-src')).toEqual([
      'https://*.googletagmanager.com',
      'https://www.googleadservices.com',
      'https://googleads.g.doubleclick.net',
      'https://www.google.com',
    ]);
    expect(sources('img-src')).toEqual([
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://*.googletagmanager.com',
      'https://*.g.doubleclick.net',
      'https://*.google.com',
      'https://www.google.com.vn',
      'https://www.googleadservices.com',
      'https://pagead2.googlesyndication.com',
    ]);
    expect(sources('connect-src')).toEqual([
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://*.googletagmanager.com',
      'https://*.g.doubleclick.net',
      'https://*.google.com',
      'https://www.google.com.vn',
      'https://www.googleadservices.com',
      'https://pagead2.googlesyndication.com',
      'https://ad.doubleclick.net',
    ]);
    // YouTube's privacy-enhanced player, Google Maps and the tag's own: nothing else may be framed.
    expect(sources('frame-src')).toEqual([
      'https://www.youtube-nocookie.com',
      'https://www.google.com',
      'https://td.doubleclick.net',
      'https://www.googletagmanager.com',
    ]);
  });

  it('lets a form send to WhatsApp alone: its short address and the one that answers for it', () => {
    // Chromium checks where a form is redirected too: wa.me sends the guest to api.whatsapp.com.
    expect(csp({ https: true, dev: false }).split('; ')).toContain(
      "form-action 'self' https://wa.me https://api.whatsapp.com",
    );
  });

  it('sends HSTS only over https, and the other headers always', () => {
    const secure = securityHeaders({ https: true, dev: false });
    expect(secure['Strict-Transport-Security']).toBe('max-age=63072000; includeSubDomains');
    expect(secure['X-Content-Type-Options']).toBe('nosniff');
    expect(secure['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(secure['Permissions-Policy']).toContain('camera=()');
    const plain = securityHeaders({ https: false, dev: false });
    expect(plain['Strict-Transport-Security']).toBeUndefined();
  });

  it('a path the proxy skips still answers with nosniff and no framing', async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const everyPath = rules.find((rule) => rule.source === '/:path*');
    expect(Object.fromEntries(everyPath?.headers.map((h) => [h.key, h.value]) ?? [])).toEqual({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
    });
    // The proxy sends the same values on the pages it handles, plus the CSP.
    expect(securityHeaders({ https: false, dev: false })).toMatchObject(STATIC_SECURITY_HEADERS);
  });
});
