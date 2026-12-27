import { usernameSchema } from '@motorent/contracts/auth';
import { bikeModelInputSchema } from '@motorent/contracts/fleet';
import { openingHoursSchema, WEEKDAYS } from '@motorent/contracts/settings';
import { datedThemeSchema } from '@motorent/contracts/themes';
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

  it('asks to fill a field left empty (null), such as a cleared amount', () => {
    expect(z.int().safeParse(null).error?.issues[0]?.message).toBe('Không được để trống.');
  });

  it('groups the digits of a numeric bound', () => {
    expect(z.int().max(1_000_000_000).safeParse(2e9).error?.issues[0]?.message).toBe(
      'Tối đa 1.000.000.000.',
    );
  });

  it('uses params.key for custom issues', () => {
    expect(usernameSchema.safeParse('la n').error?.issues[0]?.message).toBe(
      'Chỉ dùng chữ thường không dấu, số và . _ -, từ 3 đến 32 ký tự.',
    );
  });

  it('fills a placeholder from the params of a custom issue', () => {
    const r = datedThemeSchema.safeParse({
      enabled: true,
      startsOn: '2027-01-01',
      endsOn: '2027-12-31',
    });
    expect(r.error?.issues[0]?.message).toBe('Pháo hoa kéo dài tối đa 90 ngày.');
  });

  it('translates the cross-field rules of the contracts', () => {
    const hours = WEEKDAYS.map((day) => ({
      day,
      closed: false,
      opensAt: '08:00',
      closesAt: '07:00',
    }));
    expect(openingHoursSchema.safeParse(hours).error?.issues[0]?.message).toBe(
      'Giờ đóng cửa phải sau giờ mở cửa.',
    );
    const evo = {
      name: 'Evo',
      slug: 'evo',
      type: 'ELECTRIC',
      licenseClass: 'NONE',
      engineCc: null,
      motorWatts: null,
      topSpeedKmh: null,
      storageLiters: null,
      seatHeightMm: null,
      weightKg: null,
      rangeKm: null,
      dayVnd: 1,
      weekVnd: 1,
      monthVnd: 1,
      hourVnd: 1,
      depositVnd: 1,
      islandLandmark: null,
    };
    expect(bikeModelInputSchema.safeParse(evo).error?.issues[0]?.message).toBe(
      'Xe điện cần công suất (W).',
    );
    const cheapMonth = { ...evo, motorWatts: 1_500, weekVnd: 900_000, monthVnd: 800_000 };
    expect(bikeModelInputSchema.safeParse(cheapMonth).error?.issues[0]?.message).toBe(
      'Giá tháng không được thấp hơn giá tuần.',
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
