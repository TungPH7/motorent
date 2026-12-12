import { toHold, type HoldWithRelations } from './schedule.rules';

const pickupAt = new Date('2026-12-20T02:00:00.000Z');

const row: HoldWithRelations = {
  id: 'chold1',
  vehicleId: 'cvehicle1',
  customerId: 'ccustomer1',
  createdById: 'cuser1',
  pickupAt,
  returnAt: new Date('2026-12-23T02:00:00.000Z'),
  deliveryAddress: null,
  deliveryDistanceMeters: null,
  routedDistanceMeters: null,
  deliveryEstimateId: null,
  note: '',
  status: 'HELD',
  cancelReason: null,
  cancelledAt: null,
  contractId: null,
  createdAt: new Date('2026-12-12T02:00:00.000Z'),
  updatedAt: new Date('2026-12-12T02:00:00.000Z'),
  vehicle: {
    id: 'cvehicle1',
    plate: '43B1-234.56',
    bikeModelId: 'cmodel1',
    technicalStatus: 'AVAILABLE',
    bikeModel: { name: 'Honda Lead' },
  },
  customer: {
    id: 'ccustomer1',
    fullName: 'Jane Smith',
    phone: '+84 905 123 456',
    phoneHasWhatsApp: true,
  },
  createdBy: { id: 'cuser1', displayName: 'Hoa' },
};

describe('toHold', () => {
  it('marks the hold overdue from the clock, not from the time it was read', () => {
    expect(toHold(row, new Date('2026-12-20T01:59:00.000Z')).overdue).toBe(false);
    expect(toHold(row, new Date('2026-12-20T02:01:00.000Z')).overdue).toBe(true);
  });

  it('has no delivery when no address was given', () => {
    expect(toHold(row, pickupAt).delivery).toBeNull();
  });

  it('keeps both distances of a delivery staff typed over', () => {
    const delivered = {
      ...row,
      deliveryAddress: '12 Võ Nguyên Giáp',
      deliveryDistanceMeters: 5_000,
      routedDistanceMeters: 3_400,
      deliveryEstimateId: 'cestimate1',
    };
    expect(toHold(delivered, pickupAt).delivery).toEqual({
      address: '12 Võ Nguyên Giáp',
      distanceMeters: 5_000,
      routedDistanceMeters: 3_400,
      estimateId: 'cestimate1',
    });
  });
});
