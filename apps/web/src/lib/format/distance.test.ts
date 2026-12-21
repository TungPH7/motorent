import { describe, expect, it } from 'vitest';
import { formatDistance } from './distance';

const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('formatDistance', () => {
  it('writes meters as kilometres in the language of the page', () => {
    expect(formatDistance(2_000, 'en')).toBe('2 km');
    expect(formatDistance(2_500, 'en')).toBe('2.5 km');
    expect(plain(formatDistance(2_500, 'fr'))).toBe('2,5 km');
    expect(formatDistance(2_000, 'zh')).toBe('2公里');
  });
});
