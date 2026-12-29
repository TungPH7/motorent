import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Contract } from '@motorent/contracts/contracts';
import type { FineLookupResponse } from '@motorent/contracts/lookup';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;

const DAY_MS = 86_400_000;
const iso = (date: Date) => date.toISOString();
/** 09:00 in Da Nang on a day of September or October 2026. */
const at = (month: 9 | 10, day: number, minutes = 0) =>
  new Date(Date.UTC(2026, month - 1, day, 2, minutes));

describe('Fine lookup (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Agent;
  let fleet: SeededFleet;
  let rider: string;
  let paperSeq = 0;

  /** A rental entered for later, moved to `from`–`to`; returned at `to` when asked. */
  async function rentalBetween(vehicleId: string, from: Date, to: Date, returned: boolean) {
    const later = Math.floor(Date.now() / 60_000) * 60_000 + (100 + paperSeq * 4) * DAY_MS;
    const contract = (
      await staff
        .post('/api/v1/contracts')
        .set(csrf)
        .send({
          requestId: randomUUID(),
          holdId: null,
          paperNumber: `F-${(paperSeq += 1).toString().padStart(4, '0')}`,
          customerId: fleet.customerId,
          driverIds: [rider],
          vehicleId,
          pickupAt: iso(new Date(later)),
          returnAt: iso(new Date(later + 2 * DAY_MS)),
          delivery: null,
          paperRentVnd: 300_000,
          paperDeliveryFeeVnd: 0,
          adjustmentReason: '',
          deposit: { amountVnd: 2_000_000, method: 'CASH' },
          payment: { rentVnd: 300_000, method: 'CASH', foreignCash: null },
          itemsGiven: { helmets: 1, raincoats: 0, registrationCopy: true },
          pickupOdometerKm: 1_200,
          fuelPercent: 100,
          unlicensedAcknowledged: false,
          note: '',
          acknowledgeConflicts: true,
        })
        .expect(201)
    ).body as Contract;
    await prisma.contract.update({
      where: { id: contract.id },
      data: { pickupAt: from, returnAt: to },
    });
    if (returned) {
      await staff
        .post(`/api/v1/contracts/${contract.id}/return`)
        .set(csrf)
        .send({
          requestId: randomUUID(),
          returnedAt: iso(to),
          odometerKm: 1_300,
          fuelPercent: 100,
          itemsBack: { helmets: 1, raincoats: 0, registrationCopy: true },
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
        })
        .expect(201);
    }
    return contract;
  }
  const lookup = async (plate: string, when: Date) =>
    (
      await staff
        .get(`/api/v1/lookup/fine?plate=${encodeURIComponent(plate)}&at=${iso(when)}`)
        .expect(200)
    ).body as FineLookupResponse;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'vinh', password: 'staff-password-1', role: 'STAFF' });
    staff = await loginAgent(app, 'vinh', 'staff-password-1');
    fleet = await seedFleet(prisma, ['43B1-234.56', '43F1-100.02', '43F1-100.03', '43F1-777.77']);
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: {
        nationality: 'KR',
        documentType: 'PASSPORT',
        documentNumber: 'F7654321',
        documentKey: 'F7654321',
      },
    });
    rider = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Eva Hart',
          licenseClass: 'A',
          licenseNumber: '790123400005',
          licenseIssuedOn: new Date('2019-04-02T00:00:00.000Z'),
        },
      })
    ).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('finds the rental of a plate at a time, however the plate is typed', async () => {
    const contract = await rentalBetween(fleet.vehicleIds[0] ?? '', at(9, 1), at(9, 3), true);
    const during = await lookup('43b1 234.56', at(9, 2));
    expect(during.matches).toHaveLength(1);
    expect(during.matches[0]?.contract).toMatchObject({
      id: contract.id,
      customer: { nationality: 'KR', documentType: 'PASSPORT', documentNumber: 'F7654321' },
      drivers: [expect.objectContaining({ fullName: 'Eva Hart' }) as unknown],
    });
    const after = await lookup('43B1-234.56', at(9, 4));
    expect(after.matches).toEqual([]);
    expect(after.vehicles).toEqual([
      { id: fleet.vehicleIds[0], plate: '43B1-234.56', isActive: true },
    ]);
  });

  it('gives the moment of a swap to the new bike', async () => {
    const contract = await rentalBetween(fleet.vehicleIds[1] ?? '', at(9, 10), at(9, 20), false);
    const swappedAt = at(9, 15);
    await staff
      .post(`/api/v1/contracts/${contract.id}/swaps`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        toVehicleId: fleet.vehicleIds[2] ?? '',
        swappedAt: iso(swappedAt),
        fromOdometerKm: 1_300,
        fromFuelPercent: 50,
        toOdometerKm: 120,
        toFuelPercent: 100,
        reason: 'Xe hỏng',
        sendOldToMaintenance: false,
        unlicensedAcknowledged: false,
        acknowledgeConflicts: true,
      })
      .expect(201);
    expect((await lookup('43F1-100.03', swappedAt)).matches).toHaveLength(1);
    expect((await lookup('43F1-100.02', swappedAt)).matches).toEqual([]);
    expect((await lookup('43F1-100.02', at(9, 15, -1))).matches).toHaveLength(1);
  });

  it('follows a plate moved to a new bike', async () => {
    const retired = fleet.vehicleIds[3] ?? '';
    const before = await rentalBetween(retired, at(10, 1), at(10, 3), true);
    await prisma.vehicle.update({
      where: { id: retired },
      data: { isActive: false, activePlateKey: null },
    });
    const old = await prisma.vehicle.findUniqueOrThrow({ where: { id: retired } });
    const successor = await prisma.vehicle.create({
      data: {
        plate: '43F1-777.77',
        plateKey: '43F177777',
        activePlateKey: '43F177777',
        bikeModelId: old.bikeModelId,
        locationId: old.locationId,
        color: 'RED',
        purchasedOn: new Date('2026-10-05T00:00:00.000Z'),
        purchaseCondition: 'NEW',
        odometerKm: 10,
      },
    });
    const after = await rentalBetween(successor.id, at(10, 10), at(10, 12), true);
    expect((await lookup('43F1-777.77', at(10, 2))).matches.map((m) => m.contract.id)).toEqual([
      before.id,
    ]);
    expect((await lookup('43F1-777.77', at(10, 11))).matches.map((m) => m.contract.id)).toEqual([
      after.id,
    ]);
    const vehicles = (await lookup('43f1 777 77', at(10, 11))).vehicles;
    expect(vehicles.map((vehicle) => vehicle.id).sort()).toEqual([retired, successor.id].sort());
  });
});
