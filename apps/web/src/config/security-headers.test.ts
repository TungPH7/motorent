// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { securityHeaders } from './security-headers';

const PHOTOS = ['https://photos.example'];
const csp = (options: Parameters<typeof securityHeaders>[0]) =>
  securityHeaders(options)['Content-Security-Policy'] ?? '';

describe('securityHeaders', () => {
  it('sends the CSP, frame-ancestors none, and upgrade-insecure-requests only in production', () => {
    const production = csp({ https: true, dev: false, photoOrigins: PHOTOS });
    expect(production).toContain("default-src 'self'");
    expect(production).toContain("frame-ancestors 'none'");
    expect(production).toContain("object-src 'none'");
    expect(production).toContain("img-src 'self' data: https://photos.example");
    expect(production).toContain('upgrade-insecure-requests');
    expect(production).not.toContain('unsafe-eval');
    // A production build served over plain http (the local stack): WebKit would fail every request.
    expect(csp({ https: false, dev: false, photoOrigins: [] })).not.toContain(
      'upgrade-insecure-requests',
    );
    expect(csp({ https: false, dev: true, photoOrigins: [] })).toContain("'unsafe-eval'");
  });

  it('sends HSTS only over https, and the other headers always', () => {
    const secure = securityHeaders({ https: true, dev: false, photoOrigins: [] });
    expect(secure['Strict-Transport-Security']).toBe('max-age=63072000; includeSubDomains');
    expect(secure['X-Content-Type-Options']).toBe('nosniff');
    expect(secure['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(secure['Permissions-Policy']).toContain('camera=()');
    const plain = securityHeaders({ https: false, dev: false, photoOrigins: [] });
    expect(plain['Strict-Transport-Security']).toBeUndefined();
  });
});
