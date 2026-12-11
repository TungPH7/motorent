import { resolveRequestId } from './request-id';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe('resolveRequestId', () => {
  it('giữ nguyên id khi header là string (từ gateway/proxy)', () => {
    expect(resolveRequestId('abc-123')).toBe('abc-123');
  });

  it('lấy phần tử đầu khi header là mảng', () => {
    expect(resolveRequestId(['first', 'second'])).toBe('first');
  });

  it('sinh UUID mới khi header undefined', () => {
    expect(resolveRequestId(undefined)).toMatch(UUID_RE);
  });

  it('sinh UUID mới khi header là mảng rỗng', () => {
    expect(resolveRequestId([])).toMatch(UUID_RE);
  });
});
