import { describe, expect, it } from 'vitest';
import {
  contractIsOverdue,
  contractSegments,
  createContractRequestSchema,
  extendContractRequestSchema,
  extensionQuote,
  firstPeriodRentVnd,
  licenseCovers,
  paperNumberKey,
  priceAdjustments,
  recordPaymentRequestSchema,
  rentDueVnd,
  returnContractRequestSchema,
  settleReturn,
  swapVehicleRequestSchema,
  type ReturnCharge,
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

const DAY = MINUTES_PER_DAY;
const LEAD = { dayVnd: 150_000, weekVnd: 900_000, monthVnd: 2_500_000, hourVnd: 30_000 };
const START_MS = Date.parse('2026-12-20T02:00:00.000Z');
const dayAt = (days: number) => new Date(START_MS + days * DAY * 60_000).toISOString();
const late = (amountVnd: number): ReturnCharge => ({ category: 'LATE_FEE', amountVnd, note: '' });
const damage = (amountVnd: number, note: string): ReturnCharge => ({
  category: 'DAMAGE',
  amountVnd,
  note,
});

describe('rent after handover', () => {
  it('is due period by period: all of a short rental, each started 30 days of a long one', () => {
    expect(rentDueVnd(450_000, 3 * DAY, 0)).toBe(450_000);
    expect(rentDueVnd(3_750_000, 45 * DAY, 0)).toBe(2_500_000);
    expect(rentDueVnd(3_750_000, 45 * DAY, 30 * DAY - 1)).toBe(2_500_000);
    expect(rentDueVnd(3_750_000, 45 * DAY, 30 * DAY)).toBe(3_750_000);
    expect(rentDueVnd(5_833_000, 70 * DAY, 31 * DAY)).toBe(5_000_000);
    expect(firstPeriodRentVnd(3_750_000, 45 * DAY)).toBe(2_500_000);
  });

  it('quotes an extension at the price of the new total, never below what was listed', () => {
    expect(
      extensionQuote(LEAD, { pickupAt: dayAt(0), newReturnAt: dayAt(5), listedRentVnd: 450_000 }),
    ).toEqual({ listedRentVnd: 750_000, listedExtraVnd: 300_000 });
    // 25 days are capped at the month price; 32 days fall in the month tier.
    expect(
      extensionQuote(LEAD, {
        pickupAt: dayAt(0),
        newReturnAt: dayAt(32),
        listedRentVnd: 2_500_000,
      }),
    ).toEqual({ listedRentVnd: 2_667_000, listedExtraVnd: 167_000 });
  });
});

describe('rental segments', () => {
  const swapped = {
    pickupAt: '2026-12-20T02:00:00.000Z',
    returnAt: '2026-12-23T02:00:00.000Z',
    returnedAt: null,
    vehicleId: 'vehicle-2',
    swaps: [
      {
        swappedAt: '2026-12-21T05:00:00.000Z',
        fromVehicleId: 'vehicle-1',
        toVehicleId: 'vehicle-2',
      },
    ],
  };

  it('keeps each bike busy for its own part of a swapped rental', () => {
    expect(contractSegments(swapped, new Date('2026-12-22T00:00:00.000Z'))).toEqual([
      {
        vehicleId: 'vehicle-1',
        from: '2026-12-20T02:00:00.000Z',
        until: '2026-12-21T05:00:00.000Z',
      },
      {
        vehicleId: 'vehicle-2',
        from: '2026-12-21T05:00:00.000Z',
        until: '2026-12-23T02:00:00.000Z',
      },
    ]);
  });

  it('runs a late rental up to now, and a returned one up to its return', () => {
    expect(contractSegments(swapped, new Date('2026-12-24T00:00:00.000Z')).at(-1)?.until).toBe(
      '2026-12-24T00:00:00.000Z',
    );
    expect(
      contractSegments(
        { ...swapped, returnedAt: '2026-12-22T08:00:00.000Z' },
        new Date('2026-12-24T00:00:00.000Z'),
      ).at(-1)?.until,
    ).toBe('2026-12-22T08:00:00.000Z');
  });

  it('is one segment on the bike of a rental that was never swapped', () => {
    expect(
      contractSegments({ ...swapped, swaps: [] }, new Date('2026-12-22T00:00:00.000Z')),
    ).toEqual([
      {
        vehicleId: 'vehicle-2',
        from: '2026-12-20T02:00:00.000Z',
        until: '2026-12-23T02:00:00.000Z',
      },
    ]);
  });
});

describe('return settlement', () => {
  it('takes the charges from the deposit and gives the rest back', () => {
    expect(
      settleReturn({
        charges: [late(60_000), damage(100_000, 'Mất mũ')],
        rentRefundVnd: 0,
        depositHeldVnd: 2_000_000,
      }),
    ).toMatchObject({
      deductedVnd: 160_000,
      depositRefundVnd: 1_840_000,
      guestPaysVnd: 0,
      guestGetsBackVnd: 1_840_000,
      paid: [],
    });
  });

  it('splits a charge the deposit does not cover: the rest is paid by the guest', () => {
    expect(
      settleReturn({
        charges: [damage(2_500_000, 'Vỡ đèn')],
        rentRefundVnd: 0,
        depositHeldVnd: 2_000_000,
      }),
    ).toMatchObject({
      deducted: [{ category: 'DAMAGE', amountVnd: 2_000_000 }],
      paid: [{ category: 'DAMAGE', amountVnd: 500_000 }],
      depositRefundVnd: 0,
      guestPaysVnd: 500_000,
    });
  });

  it('gives a rent refund back on top of the whole deposit', () => {
    expect(
      settleReturn({ charges: [], rentRefundVnd: 100_000, depositHeldVnd: 2_000_000 }),
    ).toMatchObject({ deductedVnd: 0, depositRefundVnd: 2_000_000, guestGetsBackVnd: 2_100_000 });
  });
});

describe('addendum and return requests', () => {
  const UUID = '6f1c8a52-3b0e-4c2a-9d4e-0a7b5c3e2f11';
  const returned = {
    requestId: UUID,
    returnedAt: '2026-12-23T02:00:00.000Z',
    odometerKm: 1_400,
    fuelPercent: 50,
    itemsBack: { helmets: 2, raincoats: 1, registrationCopy: true },
    condition: '',
    pickup: null,
    paperPickupFeeVnd: 0,
    paperLateFeeVnd: 0,
    adjustmentReason: '',
    feeItems: [],
    damages: [],
    rentRefund: null,
    depositRefundMethod: 'CASH',
    payment: { method: 'CASH', foreignCash: null },
    note: '',
  };
  const returnFails = (overrides: Record<string, unknown>) =>
    !returnContractRequestSchema.safeParse({ ...returned, ...overrides }).success;

  it('takes a return as the paper has it', () => {
    expect(returnContractRequestSchema.safeParse(returned).success).toBe(true);
  });

  it('needs a reason for a rent refund, and one line per fee item of at most ten', () => {
    expect(returnFails({ rentRefund: { amountVnd: 100_000, reason: ' ' } })).toBe(true);
    expect(returnFails({ rentRefund: { amountVnd: 100_000, reason: 'Trả sớm' } })).toBe(false);
    expect(
      returnFails({
        feeItems: [
          { feeItemId: 'cfee1', quantity: 1 },
          { feeItemId: 'cfee1', quantity: 2 },
        ],
      }),
    ).toBe(true);
    expect(returnFails({ feeItems: [{ feeItemId: 'cfee1', quantity: 11 }] })).toBe(true);
  });

  it('needs the reason of a swap, and the id the extension form made', () => {
    const swap = {
      requestId: UUID,
      toVehicleId: 'cvehicle2',
      swappedAt: '2026-12-21T05:00:00.000Z',
      fromOdometerKm: 1_300,
      fromFuelPercent: 50,
      toOdometerKm: 5_000,
      toFuelPercent: 100,
      reason: ' ',
      sendOldToMaintenance: true,
      unlicensedAcknowledged: false,
      acknowledgeConflicts: false,
    };
    expect(swapVehicleRequestSchema.safeParse(swap).success).toBe(false);
    expect(swapVehicleRequestSchema.safeParse({ ...swap, reason: 'Xe hỏng' }).success).toBe(true);
    const extension = {
      requestId: UUID,
      newReturnAt: '2026-12-25T02:00:00.000Z',
      paperExtraVnd: 300_000,
      adjustmentReason: '',
      payment: { rentVnd: 300_000, method: 'CASH', foreignCash: null },
      note: '',
      acknowledgeConflicts: false,
    };
    expect(extendContractRequestSchema.safeParse(extension).success).toBe(true);
    expect(
      extendContractRequestSchema.safeParse({ ...extension, requestId: 'not-a-uuid' }).success,
    ).toBe(false);
  });
});

describe('payments after handover', () => {
  const back = {
    requestId: '7b0c6a8e-3f4d-4c2a-9b1e-5d6f7a8b9c0d',
    category: 'RENT',
    amountVnd: -50_000,
    method: 'CASH',
    foreignCash: null,
    note: '',
  };

  it('takes a correction back as a negative amount, only with a reason', () => {
    const refused = recordPaymentRequestSchema.safeParse(back);
    expect(refused.success).toBe(false);
    expect(refused.error?.issues[0]?.path).toEqual(['note']);
    expect(recordPaymentRequestSchema.safeParse({ ...back, note: 'Nhập thừa' }).success).toBe(true);
    expect(recordPaymentRequestSchema.safeParse({ ...back, amountVnd: 0, note: 'x' }).success).toBe(
      false,
    );
  });

  it('takes the charges a return adds, such as a late fee', () => {
    expect(
      recordPaymentRequestSchema.safeParse({ ...back, category: 'LATE_FEE', amountVnd: 60_000 })
        .success,
    ).toBe(true);
  });
});
