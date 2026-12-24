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
    // Photos come through the site itself (/photos, /_next/image); map tiles come from OpenStreetMap.
    expect(production).toContain("img-src 'self' data: https://tile.openstreetmap.org ");
    expect(production).toContain('upgrade-insecure-requests');
    expect(production).not.toContain('unsafe-eval');
    // A production build served over plain http (the local stack): WebKit would fail every request.
    expect(csp({ https: false, dev: false })).not.toContain('upgrade-insecure-requests');
    expect(csp({ https: false, dev: true })).toContain("'unsafe-eval'");
  });

  it("lets a page frame YouTube's privacy-enhanced player and Google's conversion page, nothing else", () => {
    expect(csp({ https: true, dev: false })).toContain(
      'frame-src https://www.youtube-nocookie.com https://td.doubleclick.net;',
    );
  });

  it("lets Google's tag load, send its data and frame its conversion page", () => {
    const policy = csp({ https: true, dev: false });
    const directive = (name: string) =>
      policy.split('; ').find((part) => part.startsWith(`${name} `)) ?? '';
    expect(directive('script-src')).toContain('https://*.googletagmanager.com');
    for (const name of ['img-src', 'connect-src']) {
      for (const origin of [
        'https://*.google-analytics.com',
        'https://*.analytics.google.com',
        'https://*.googletagmanager.com',
        'https://*.g.doubleclick.net',
        'https://*.google.com',
      ]) {
        expect(directive(name)).toContain(origin);
      }
    }
    expect(directive('frame-src')).toContain('https://td.doubleclick.net');
    expect(directive('frame-src')).toContain('https://www.youtube-nocookie.com');
  });

  it("lets a page load images from OpenStreetMap's tile server", () => {
    expect(csp({ https: true, dev: false })).toContain('https://tile.openstreetmap.org');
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
