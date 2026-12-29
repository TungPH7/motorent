import { describe, expect, it } from 'vitest';
import { DIAL, dialPoint, dialShape, wedge } from './dial-shape';

describe('dialPoint', () => {
  it('goes clockwise from midnight at the top, 24 hours round', () => {
    expect(dialPoint(100, 0)).toEqual([DIAL.x, DIAL.y - 100]);
    expect(dialPoint(100, 6)).toEqual([DIAL.x + 100, DIAL.y]);
    expect(dialPoint(100, 12)).toEqual([DIAL.x, DIAL.y + 100]);
    expect(dialPoint(100, 18)).toEqual([DIAL.x - 100, DIAL.y]);
  });
});

describe('wedge', () => {
  it('takes the long way round for more than half the dial', () => {
    expect(wedge(0, 6)).toContain('0 0 1');
    expect(wedge(4, 24)).toContain('0 1 1');
  });
});

describe('dialShape', () => {
  it('has a wedge for each hour paid by the hour, after the free one', () => {
    expect(dialShape(4)).toMatchObject({ hours: [1, 2, 3], coverFrom: 4 });
    expect(dialShape(2)).toMatchObject({ hours: [1], coverFrom: 2 });
  });

  it('has none when the first late hour already costs a day', () => {
    for (const paidUntil of [0, 1]) {
      expect(dialShape(paidUntil)).toMatchObject({ hours: [], coverFrom: 1 });
      expect(dialShape(paidUntil).leaders.hourly).toBeNull();
    }
  });

  it('points from the dial to each rule, as drawn', () => {
    const { leaders } = dialShape(4);
    expect(leaders.free?.path).toMatch(/L660 75H914$/);
    expect(leaders.hourly?.path).toMatch(/L812 217H914$/);
    expect(leaders.day?.path).toMatch(/L866 441H914$/);
    // Two hours or fewer: out past the numbers first, then down.
    expect(dialShape(2).leaders.hourly?.path).toContain('H774L812');
  });

  it('draws no line across the dial when the hours run far round', () => {
    expect(dialShape(24)).toMatchObject({ coverFrom: 24 });
    expect(dialShape(24).leaders.day).toBeNull();
    const [x] = dialShape(24).leaders.hourly?.at ?? [0];
    expect(x).toBeGreaterThan(774);
  });
});
