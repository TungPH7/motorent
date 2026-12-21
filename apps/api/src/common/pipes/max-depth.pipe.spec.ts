import { BadRequestException } from '@nestjs/common';
import { MaxDepthPipe, nestingDepth } from './max-depth.pipe';

function nested(levels: number): unknown {
  let value: unknown = 'leaf';
  for (let i = 0; i < levels; i += 1) value = { content: [value] };
  return value;
}

describe('nestingDepth', () => {
  it('counts objects and arrays inside each other', () => {
    expect(nestingDepth('x')).toBe(0);
    expect(nestingDepth({})).toBe(1);
    expect(nestingDepth({ a: [{ b: 1 }] })).toBe(3);
  });

  it('measures a very deep value without overflowing the stack', () => {
    expect(nestingDepth(nested(100_000))).toBe(200_000);
  });
});

describe('MaxDepthPipe', () => {
  it('lets a shallow value through unchanged', () => {
    const value = nested(3);
    expect(new MaxDepthPipe(10, 'body').transform(value)).toBe(value);
  });

  it('answers 400 for a value nested deeper than the limit', () => {
    expect(() => new MaxDepthPipe(10, 'body').transform(nested(50))).toThrow(BadRequestException);
  });
});
