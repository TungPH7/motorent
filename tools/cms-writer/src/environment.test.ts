import { describe, expect, it } from 'vitest';
import { readEnvironment } from './environment.js';

const TOKEN = 'mrw_x';

describe('readEnvironment', () => {
  it('reads both variables and drops a trailing slash', () => {
    expect(
      readEnvironment({ MOTORENT_API_URL: 'https://api.test/', MOTORENT_API_TOKEN: TOKEN }),
    ).toEqual({ ok: true, baseUrl: 'https://api.test', token: TOKEN });
  });

  it.each([
    ['MOTORENT_API_URL', { MOTORENT_API_TOKEN: TOKEN }],
    ['MOTORENT_API_TOKEN', { MOTORENT_API_URL: 'https://api.test' }],
    ['MOTORENT_API_TOKEN', { MOTORENT_API_URL: 'https://api.test', MOTORENT_API_TOKEN: '  ' }],
  ])('names %s when it is missing', (name, env) => {
    expect(readEnvironment(env)).toEqual({ ok: false, variable: name, reason: 'missing' });
  });

  it.each([
    ['quotes', '"mrw_abc123"'],
    ['single quotes', "'mrw_abc123'"],
    ['a space inside', 'mrw_abc 123'],
    ['a wrong prefix', 'abc_123'],
    ['no secret', 'mrw_'],
    ['an extra character', 'mrw_abc=123'],
  ])('names MOTORENT_API_TOKEN when the token has %s', (_why, value) => {
    expect(
      readEnvironment({ MOTORENT_API_URL: 'https://api.test', MOTORENT_API_TOKEN: value }),
    ).toEqual({
      ok: false,
      variable: 'MOTORENT_API_TOKEN',
      reason: 'malformed',
    });
  });

  it('ignores spaces and a newline around the token', () => {
    expect(
      readEnvironment({
        MOTORENT_API_URL: 'https://api.test',
        MOTORENT_API_TOKEN: ' mrw_a-B_9 \n',
      }),
    ).toMatchObject({ ok: true, token: 'mrw_a-B_9' });
  });

  it.each([
    'http://api.example.com',
    'ftp://api.test',
    'not a url',
    'http://localhost.evil.com',
    'http://127.0.0.1.nip.io',
    'http://localhost@evil.com',
    'HTTP://EVIL.com',
  ])('refuses %s and names the variable', (url) => {
    expect(readEnvironment({ MOTORENT_API_URL: url, MOTORENT_API_TOKEN: TOKEN })).toEqual({
      ok: false,
      variable: 'MOTORENT_API_URL',
      reason: 'insecure',
    });
  });

  it.each([
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'http://[::1]:3001',
    'https://api.test',
    'HTTP://LOCALHOST',
  ])('accepts %s', (url) => {
    expect(readEnvironment({ MOTORENT_API_URL: url, MOTORENT_API_TOKEN: TOKEN }).ok).toBe(true);
  });
});
