import { describe, expect, it } from 'vitest';
import { measuredAddress } from './measured-address';

describe('measuredAddress', () => {
  it('leaves out the bike a guest is looking at, and keeps the rest', () => {
    expect(measuredAddress('https://motorent.test/en/bikes/evo?bike=43T1-000.01')).toBe(
      'https://motorent.test/en/bikes/evo',
    );
    expect(
      measuredAddress(
        'https://motorent.test/en/bikes/evo?gclid=a1&bike=43T1-000.01&utm_source=x#top',
      ),
    ).toBe('https://motorent.test/en/bikes/evo?gclid=a1&utm_source=x#top');
  });

  it('does not touch an address without one', () => {
    const address = 'https://motorent.test/en?utm_term=xe%20m%C3%A1y+da+nang';
    expect(measuredAddress(address)).toBe(address);
  });
});
