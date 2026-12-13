import { randomUUID } from 'node:crypto';
import type { PrismaService } from '../../src/database/prisma.service';

export interface SeededFleet {
  locationId: string;
  bikeModelId: string;
  vehicleIds: string[];
  customerId: string;
}

/**
 * One location, a Honda Lead, one vehicle per plate and a made-up customer, inserted straight into the
 * database (no audit rows), for e2e setup of holds and deliveries.
 */
export async function seedFleet(prisma: PrismaService, plates: string[]): Promise<SeededFleet> {
  const location = await prisma.location.create({
    data: { name: 'Cơ sở 1', address: '1 Bạch Đằng, Hải Châu, Đà Nẵng' },
  });
  const model = await prisma.bikeModel.create({
    data: {
      name: 'Honda Lead',
      // seedFleet runs many times against one database.
      slug: `honda-lead-${randomUUID().slice(0, 8)}`,
      type: 'SCOOTER',
      licenseClass: 'A1',
      engineCc: 125,
      dayVnd: 150_000,
      weekVnd: 900_000,
      monthVnd: 2_500_000,
      hourVnd: 30_000,
      depositVnd: 2_000_000,
    },
  });
  const vehicleIds: string[] = [];
  for (const plate of plates) {
    const vehicle = await prisma.vehicle.create({
      data: {
        plate,
        plateKey: plate.replace(/[^A-Z0-9]/gi, '').toUpperCase(),
        activePlateKey: plate.replace(/[^A-Z0-9]/gi, '').toUpperCase(),
        bikeModelId: model.id,
        locationId: location.id,
        color: 'Trắng',
        purchasedOn: new Date('2026-11-02T00:00:00.000Z'),
        purchaseCondition: 'NEW',
        odometerKm: 120,
      },
    });
    vehicleIds.push(vehicle.id);
  }
  const customer = await prisma.customer.create({
    data: { fullName: 'Jane Smith', phone: '+84 905 123 456', phoneKey: '84905123456' },
  });
  return {
    locationId: location.id,
    bikeModelId: model.id,
    vehicleIds,
    customerId: customer.id,
  };
}
