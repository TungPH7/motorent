import { afterEach, describe, expect, it, vi } from 'vitest';
import { CSV_URL_REVOKE_MS, downloadCsv } from './download-csv';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('downloadCsv', () => {
  it('keeps the CSV link alive for a minute', () => {
    vi.useFakeTimers();
    const revoke = vi.fn();
    URL.createObjectURL = vi.fn(() => 'blob:csv-1');
    URL.revokeObjectURL = revoke;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    downloadCsv('doanh-thu.csv', 'a,b\r\n');
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(CSV_URL_REVOKE_MS);
    expect(revoke).toHaveBeenCalledWith('blob:csv-1');
  });
});
