import { PREVIEW_TOKEN_TTL_MS } from '@motorent/contracts/articles';
import { signPreviewToken, verifyPreviewToken } from './preview-token';

const SECRET = 'a'.repeat(32);
const NOW = new Date('2026-12-21T10:00:00.000Z');
const claims = {
  articleId: 'article-1',
  locale: 'en' as const,
  expiresAt: new Date(NOW.getTime() + PREVIEW_TOKEN_TTL_MS),
};

describe('preview token', () => {
  it('gives back the claims it signed', () => {
    const token = signPreviewToken(claims, SECRET);
    expect(verifyPreviewToken(token, SECRET, NOW)).toEqual({
      articleId: 'article-1',
      locale: 'en',
    });
  });

  it('is two base64url parts joined by a dot', () => {
    expect(signPreviewToken(claims, SECRET)).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it('expires', () => {
    const token = signPreviewToken(claims, SECRET);
    const justBefore = new Date(claims.expiresAt.getTime() - 1);
    expect(verifyPreviewToken(token, SECRET, justBefore)).not.toBeNull();
    expect(verifyPreviewToken(token, SECRET, claims.expiresAt)).toBeNull();
    expect(verifyPreviewToken(token, SECRET, new Date(claims.expiresAt.getTime() + 1))).toBeNull();
  });

  it('refuses a payload with one character changed', () => {
    const token = signPreviewToken(claims, SECRET);
    const [payload = '', signature = ''] = token.split('.');
    const flipped = (payload[0] === 'e' ? 'f' : 'e') + payload.slice(1);
    expect(verifyPreviewToken(`${flipped}.${signature}`, SECRET, NOW)).toBeNull();
  });

  it('refuses another key', () => {
    const token = signPreviewToken(claims, SECRET);
    expect(verifyPreviewToken(token, 'b'.repeat(32), NOW)).toBeNull();
  });

  it('answers null, never throws, for garbage', () => {
    const [payload = ''] = signPreviewToken(claims, SECRET).split('.');
    const garbage = [
      '',
      'x',
      '.',
      'a.b.c',
      '%%%.%%%',
      `${payload}.`,
      `${payload}.short`,
      `${Buffer.from('not json').toString('base64url')}.${'A'.repeat(43)}`,
    ];
    for (const token of garbage) {
      expect(verifyPreviewToken(token, SECRET, NOW)).toBeNull();
    }
  });
});
