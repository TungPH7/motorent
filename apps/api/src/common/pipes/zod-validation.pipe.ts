import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ERROR_CODES, type FieldError } from '@motorent/contracts/errors';
import type { z } from 'zod';

/**
 * Validates a request part with a zod schema from @motorent/contracts (NestJS "object schema validation").
 * Returns the parsed value (trimmed, lowercased… as the schema says). On failure it throws
 * 400 VALIDATION_FAILED with one entry per issue: the field path, and as message either the
 * issue's `params.key` (custom rules) or the zod issue code, which the UI translates.
 */
@Injectable()
export class ZodValidationPipe<T extends z.ZodType> implements PipeTransform<unknown, z.output<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.output<T> {
    const result = this.schema.safeParse(value);
    if (result.success) {
      return result.data;
    }
    const errors: FieldError[] = result.error.issues.map((issue) => {
      const params =
        'params' in issue ? (issue.params as Record<string, unknown> | undefined) : undefined;
      const key = typeof params?.key === 'string' ? params.key : undefined;
      const field = issue.path.map(String).join('.');
      return field.length > 0
        ? { field, message: key ?? issue.code }
        : { message: key ?? issue.code };
    });
    throw new BadRequestException({ code: ERROR_CODES.VALIDATION_FAILED, errors });
  }
}
