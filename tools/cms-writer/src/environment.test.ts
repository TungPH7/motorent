import { describe, expect, it } from 'vitest';
import { readEnvironment } from './environment.js';

describe('readEnvironment', () => {
  it('reads both variables and drops a trailing slash', () => {
    expect(
      readEnvironment({ MOTORENT_API_URL: 'https://api.test/', MOTORENT_API_TOKEN: 'mrw_x' }),
    ).toEqual({ ok: true, baseUrl: 'https://api.test', token: 'mrw_x' });
  });

  it.each([
    ['MOTORENT_API_URL', { MOTORENT_API_TOKEN: 'mrw_x' }],
    ['MOTORENT_API_TOKEN', { MOTORENT_API_URL: 'https://api.test' }],
    ['MOTORENT_API_TOKEN', { MOTORENT_API_URL: 'https://api.test', MOTORENT_API_TOKEN: '  ' }],
  ])('names %s when it is missing', (name, env) => {
    expect(readEnvironment(env)).toEqual({ ok: false, missing: name });
  });
});
