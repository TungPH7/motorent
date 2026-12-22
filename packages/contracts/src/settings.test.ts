import { describe, expect, it } from 'vitest';
import { CHAT_APPS, DEFAULT_SECOND_APP } from './chat.js';
import { createFeeItemRequestSchema } from './fee-items.js';
import { createLocationRequestSchema } from './locations.js';
import {
  type OpeningHours,
  updateChatSettingsRequestSchema,
  updateShopSettingsRequestSchema,
  WEEKDAYS,
} from './settings.js';

const week: OpeningHours = WEEKDAYS.map((day) => ({
  day,
  closed: day === 'SUN',
  opensAt: '07:30',
  closesAt: '21:00',
}));

const settings = {
  shopName: 'Tiệm xe',
  shortName: '',
  phone: '0905 000 000',
  address: '',
  email: '',
  openingHours: week,
  delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 },
};

describe('shop settings', () => {
  it('accepts a full week, an empty email and no opening hours yet', () => {
    expect(updateShopSettingsRequestSchema.safeParse(settings).success).toBe(true);
    expect(
      updateShopSettingsRequestSchema.safeParse({ ...settings, openingHours: null }).success,
    ).toBe(true);
  });

  it('rejects opening hours that close before they open, on that day only', () => {
    const hours = week.map((d, i) => (i === 2 ? { ...d, opensAt: '21:00', closesAt: '07:30' } : d));
    const result = updateShopSettingsRequestSchema.safeParse({ ...settings, openingHours: hours });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'openingHours.2.closesAt',
    ]);
  });

  it('ignores the times of a closed day', () => {
    const hours = week.map((d) =>
      d.day === 'SUN' ? { ...d, opensAt: '21:00', closesAt: '07:30' } : d,
    );
    expect(
      updateShopSettingsRequestSchema.safeParse({ ...settings, openingHours: hours }).success,
    ).toBe(true);
  });

  it('rejects a week of 6 days, days out of order, and an hour like 24:00', () => {
    expect(
      updateShopSettingsRequestSchema.safeParse({ ...settings, openingHours: week.slice(0, 6) })
        .success,
    ).toBe(false);
    expect(
      updateShopSettingsRequestSchema.safeParse({ ...settings, openingHours: [...week].reverse() })
        .success,
    ).toBe(false);
    const late = week.map((d) => ({ ...d, closesAt: '24:00' }));
    expect(
      updateShopSettingsRequestSchema.safeParse({ ...settings, openingHours: late }).success,
    ).toBe(false);
  });

  it('rejects a bad email and a negative delivery fee', () => {
    expect(
      updateShopSettingsRequestSchema.safeParse({ ...settings, email: 'not-an-email' }).success,
    ).toBe(false);
    expect(
      updateShopSettingsRequestSchema.safeParse({
        ...settings,
        delivery: { freeDistanceMeters: 2_000, feePerKmVnd: -1 },
      }).success,
    ).toBe(false);
  });
});

describe('locations and fee items', () => {
  it('trims names and needs an address', () => {
    expect(
      createLocationRequestSchema.parse({ name: ' Cơ sở 1 ', address: ' 1 Bạch Đằng ' }),
    ).toEqual({ name: 'Cơ sở 1', address: '1 Bạch Đằng' });
    expect(createLocationRequestSchema.safeParse({ name: 'Cơ sở 1', address: '' }).success).toBe(
      false,
    );
  });

  it('accepts a fee in whole đồng only', () => {
    expect(
      createFeeItemRequestSchema.safeParse({ name: 'Mất mũ', amountVnd: 150_000 }).success,
    ).toBe(true);
    expect(createFeeItemRequestSchema.safeParse({ name: 'Mất mũ', amountVnd: 1.5 }).success).toBe(
      false,
    );
  });
});

describe('chat settings', () => {
  it('needs the second app of every language', () => {
    const chatChannels = CHAT_APPS.map((app) => ({ app, handle: '', enabled: false }));
    const parse = (secondApps: unknown) =>
      updateChatSettingsRequestSchema.safeParse({ chatChannels, googleReviewUrl: '', secondApps })
        .success;
    expect(parse(DEFAULT_SECOND_APP)).toBe(true);
    expect(parse({ ...DEFAULT_SECOND_APP, ko: 'WHATSAPP' })).toBe(false);
    expect(parse(undefined)).toBe(false);
  });

  it('takes an https Google review link or none', () => {
    const chatChannels = CHAT_APPS.map((app) => ({ app, handle: '', enabled: false }));
    const parse = (googleReviewUrl: string) =>
      updateChatSettingsRequestSchema.safeParse({
        chatChannels,
        googleReviewUrl,
        secondApps: DEFAULT_SECOND_APP,
      }).success;
    expect(parse('')).toBe(true);
    expect(parse('https://g.page/r/fake/review')).toBe(true);
    expect(parse('http://g.page/r/fake/review')).toBe(false);
    expect(parse('g.page/r/fake/review')).toBe(false);
  });
});
