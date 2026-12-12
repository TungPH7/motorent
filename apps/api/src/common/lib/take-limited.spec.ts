import { takeLimited } from './take-limited';

describe('takeLimited', () => {
  it('cuts a list one past the limit and says so', () => {
    const rows = Array.from({ length: 201 }, (_, index) => index);
    expect(takeLimited(rows, 200)).toEqual({ data: rows.slice(0, 200), truncated: true });
    expect(takeLimited(rows.slice(0, 200), 200)).toEqual({
      data: rows.slice(0, 200),
      truncated: false,
    });
  });
});
