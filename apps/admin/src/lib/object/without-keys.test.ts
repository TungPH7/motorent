import { describe, expect, it } from 'vitest';
import { withoutKeys } from './without-keys';

describe('withoutKeys', () => {
  it('returns a copy without the key and leaves the original alone', () => {
    const original = { id: 'm1', name: 'Lead', isActive: true };
    expect(withoutKeys(original, 'id', 'isActive')).toEqual({ name: 'Lead' });
    expect(original).toEqual({ id: 'm1', name: 'Lead', isActive: true });
  });
});
