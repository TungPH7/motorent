import { contractBusyUntil } from './find-conflicts';

describe('contractBusyUntil', () => {
  const now = new Date('2026-12-21T05:00:00.000Z');

  it('ends a rental at its expected return while that is still ahead', () => {
    const returnAt = new Date('2026-12-22T02:00:00.000Z');
    expect(contractBusyUntil(returnAt, now)).toEqual(returnAt);
  });

  it('keeps a rental past its return time busy until now: the bike is not back', () => {
    expect(contractBusyUntil(new Date('2026-12-20T02:00:00.000Z'), now)).toEqual(now);
  });
});
