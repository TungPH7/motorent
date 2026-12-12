import { resolveRequestId } from './request-id';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe('resolveRequestId', () => {
  it('keeps the id of a string header (from a proxy)', () => {
    expect(resolveRequestId('abc-123')).toBe('abc-123');
  });

  it('takes the first value of a repeated header', () => {
    expect(resolveRequestId(['first', 'second'])).toBe('first');
  });

  it('makes a new UUID without the header', () => {
    expect(resolveRequestId(undefined)).toMatch(UUID_RE);
  });

  it('makes a new UUID for an empty header list', () => {
    expect(resolveRequestId([])).toMatch(UUID_RE);
  });
});
