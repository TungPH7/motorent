import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';

/**
 * How many objects and arrays sit inside each other at the deepest point. Walks with a list, not
 * recursion, so a value nested a hundred thousand levels deep cannot overflow the call stack.
 */
export function nestingDepth(value: unknown): number {
  let deepest = 0;
  const pending: { node: unknown; depth: number }[] = [{ node: value, depth: 0 }];
  for (let item = pending.pop(); item !== undefined; item = pending.pop()) {
    if (typeof item.node !== 'object' || item.node === null) continue;
    const depth = item.depth + 1;
    if (depth > deepest) deepest = depth;
    for (const child of Object.values(item.node)) pending.push({ node: child, depth });
  }
  return deepest;
}

/**
 * Refuses a request part nested deeper than `max` before the zod schema walks it: zod recurses, so
 * a body thousands of levels deep would overflow the stack and answer 500 instead of 400.
 */
@Injectable()
export class MaxDepthPipe implements PipeTransform<unknown, unknown> {
  constructor(
    private readonly max: number,
    private readonly field: string,
  ) {}

  transform(value: unknown): unknown {
    if (nestingDepth(value) > this.max) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        errors: [{ field: this.field, message: 'tooDeep' }],
      });
    }
    return value;
  }
}
