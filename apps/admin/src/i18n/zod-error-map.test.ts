import { usernameSchema } from '@motorent/contracts/auth';
import { newPasswordSchema } from '@motorent/contracts/users';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { translateVi } from '~/testing/translate-vi';
import { createZodErrorMap } from './zod-error-map';

describe('createZodErrorMap', () => {
  z.config({ customError: createZodErrorMap(translateVi) });

  it('turns a too-short password into the Vietnamese message with its minimum', () => {
    const r = newPasswordSchema.safeParse('short');
    expect(r.error?.issues[0]?.message).toBe('Cần ít nhất 12 ký tự.');
  });

  it('turns a too-long text into the message with its maximum', () => {
    const r = newPasswordSchema.safeParse('x'.repeat(129));
    expect(r.error?.issues[0]?.message).toBe('Tối đa 128 ký tự.');
  });

  it('uses params.key for custom issues', () => {
    expect(usernameSchema.safeParse('la n').error?.issues[0]?.message).toBe(
      'Chỉ dùng chữ thường không dấu, số và . _ -, từ 3 đến 32 ký tự.',
    );
  });

  it('names an unknown option', () => {
    expect(z.enum(['OWNER', 'STAFF']).safeParse('ADMIN').error?.issues[0]?.message).toBe(
      'Giá trị không hợp lệ.',
    );
  });

  it('speaks of numbers, not characters, for a number below its minimum', () => {
    expect(z.number().min(1).safeParse(0).error?.issues[0]?.message).toBe('Cần ít nhất 1.');
  });
});
