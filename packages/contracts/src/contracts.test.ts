import { describe, expect, it } from 'vitest';
import {
  contractIsOverdue,
  createContractRequestSchema,
  firstPeriodRentVnd,
  licenseCovers,
  paperNumberKey,
  priceAdjustments,
} from './contracts.js';
import { MINUTES_PER_DAY } from './pricing.js';

// 20/12 09:00 → 23/12 09:00 in Da Nang (UTC+7).
const contract = {
  requestId: '6f1c8a52-3b0e-4c2a-9d4e-0a7b5c3e2f11',
  holdId: null,
  paperNumber: 'A-0123',
  customerId: 'ccustomer1',
  driverIds: ['cdriver1'],
  vehicleId: 'cvehicle1',
  pickupAt: '2026-12-20T02:00:00.000Z',
  returnAt: '2026-12-23T02:00:00.000Z',
  delivery: null,
  paperRentVnd: 450_000,
  paperDeliveryFeeVnd: 0,
  adjustmentReason: '',
  deposit: { amountVnd: 2_000_000, method: 'CASH' },
  payment: { rentVnd: 450_000, method: 'CASH', foreignCash: null },
  itemsGiven: { helmets: 2, raincoats: 1, registrationCopy: true },
  pickupOdometerKm: 1_200,
  fuelPercent: 50,
  unlicensedAcknowledged: false,
  note: '',
  acknowledgeConflicts: false,
};

const fails = (overrides: Record<string, unknown>) =>
  !createContractRequestSchema.safeParse({ ...contract, ...overrides }).success;

describe('contract rules', () => {
  it('keys a paper number the way staff type it', () => {
    expect(paperNumberKey('a 0123')).toBe(paperNumberKey('A-0123'));
  });

  it('lets a higher licence class ride a model, never a lower one', () => {
    expect(licenseCovers('A', 'A1')).toBe(true);
    expect(licenseCovers('A1', 'A')).toBe(false);
    expect(licenseCovers('NONE', 'NONE')).toBe(true);
    expect(licenseCovers('NONE', 'A1')).toBe(false);
  });

  it('takes the first 30 days of a long rental at pick-up, and all of a short one', () => {
    expect(firstPeriodRentVnd(2_500_000, 30 * MINUTES_PER_DAY)).toBe(2_500_000);
    expect(firstPeriodRentVnd(3_750_000, 45 * MINUTES_PER_DAY)).toBe(2_500_000);
    expect(firstPeriodRentVnd(450_000, 3 * MINUTES_PER_DAY)).toBe(450_000);
  });

  it('turns a paper amount below or above the listed price into a discount or a surcharge', () => {
    expect(
      priceAdjustments(
        { rentVnd: 450_000, deliveryFeeVnd: 15_000 },
        { rentVnd: 400_000, deliveryFeeVnd: 15_000 },
      ),
    ).toEqual([{ line: 'RENT', kind: 'DISCOUNT', amountVnd: 50_000 }]);
    expect(
      priceAdjustments(
        { rentVnd: 450_000, deliveryFeeVnd: 0 },
        { rentVnd: 450_000, deliveryFeeVnd: 20_000 },
      ),
    ).toEqual([{ line: 'DELIVERY', kind: 'SURCHARGE', amountVnd: 20_000 }]);
    expect(
      priceAdjustments({ rentVnd: 1, deliveryFeeVnd: 0 }, { rentVnd: 1, deliveryFeeVnd: 0 }),
    ).toEqual([]);
  });

  it('marks an active contract overdue once its return time has passed', () => {
    const now = new Date('2026-12-23T03:00:00.000Z');
    expect(contractIsOverdue({ status: 'ACTIVE', returnAt: contract.returnAt }, now)).toBe(true);
    expect(contractIsOverdue({ status: 'ACTIVE', returnAt: '2026-12-23T04:00:00.000Z' }, now)).toBe(
      false,
    );
  });
});

describe('contract request', () => {
  it('takes a contract as the paper has it', () => {
    expect(createContractRequestSchema.safeParse(contract).success).toBe(true);
  });

  it('needs one to three different riders', () => {
    expect(fails({ driverIds: [] })).toBe(true);
    expect(fails({ driverIds: ['cdriver1', 'cdriver1'] })).toBe(true);
    expect(fails({ driverIds: ['a', 'b', 'c', 'd'] })).toBe(true);
  });

  it('keeps fuel within 0–100 %, foreign cash to cents and a paper number with a digit or letter', () => {
    expect(fails({ fuelPercent: 101 })).toBe(true);
    expect(
      fails({
        payment: {
          rentVnd: 450_000,
          method: 'CASH',
          foreignCash: { currency: 'USD', amount: 10.123 },
        },
      }),
    ).toBe(true);
    expect(
      fails({
        payment: {
          rentVnd: 450_000,
          method: 'CASH',
          foreignCash: { currency: 'USD', amount: 18.5 },
        },
      }),
    ).toBe(false);
    expect(fails({ paperNumber: ' - ' })).toBe(true);
  });

  it('needs the id the form made once, so a request sent again is known', () => {
    expect(fails({ requestId: undefined })).toBe(true);
    expect(fails({ requestId: 'not-a-uuid' })).toBe(true);
  });

  it('takes the cash of currencies counted in millions, such as rupiah', () => {
    const rupiah = { currency: 'IDR', amount: 5_000_000 };
    expect(fails({ payment: { rentVnd: 2_500_000, method: 'CASH', foreignCash: rupiah } })).toBe(
      false,
    );
  });

  it('refuses a return before the pick-up, as a hold does', () => {
    expect(fails({ returnAt: contract.pickupAt })).toBe(true);
  });
});
