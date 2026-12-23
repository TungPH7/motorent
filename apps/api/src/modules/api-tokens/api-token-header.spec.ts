import { readApiToken } from './api-token-header';

describe('readApiToken', () => {
  it('reads a writer token from a bearer header', () => {
    expect(readApiToken('Bearer mrw_abc')).toBe('mrw_abc');
    expect(readApiToken('bearer mrw_abc')).toBe('mrw_abc');
    expect(readApiToken('BEARER   mrw_abc')).toBe('mrw_abc');
  });

  it('ignores a missing header, another scheme and a bearer value that is not a writer token', () => {
    expect(readApiToken(undefined)).toBeNull();
    expect(readApiToken('Basic mrw_abc')).toBeNull();
    expect(readApiToken('Bearer eyJhbGciOi')).toBeNull();
    expect(readApiToken('Bearer ')).toBeNull();
  });
});
