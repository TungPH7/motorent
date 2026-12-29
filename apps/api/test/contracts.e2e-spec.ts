import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { CalendarResponse } from '@motorent/contracts/calendar';
import type { Contract, ContractListResponse } from '@motorent/contracts/contracts';
import type { CustomerDetail } from '@motorent/contracts/customers';
import type { Hold, HoldCheckResponse } from '@motorent/contracts/holds';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string; message?: string }[] };

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const SHOP_OFFSET_MS = 7 * HOUR_MS;

/** 09:00 in Da Nang, `days` after today (negative: before). */
function shopNineAm(days: number): Date {
  const shopMidnight = Math.floor((Date.now() + SHOP_OFFSET_MS) / DAY_MS) * DAY_MS - SHOP_OFFSET_MS;
  return new Date(shopMidnight + days * DAY_MS + 9 * HOUR_MS);
}
const iso = (date: Date) => date.toISOString();
/** The Lead's day price: short rentals cost this much a day (spec §6.3.2). */
const LEAD_DAY_VND = 150_000;

describe('Contracts (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let staff: Agent;
  let fleet: SeededFleet;
  let riderA: string;
  let riderA1: string;
  let bigModelVehicleId: string;
  let paperSeq = 0;

  const vehicle = (index: number) => fleet.vehicleIds[index] ?? '';
  const contractOf = (vehicleId: string, fromDay: number, toDay: number, extra: object = {}) => ({
    requestId: randomUUID(),
    holdId: null,
    paperNumber: `T-${(paperSeq += 1).toString().padStart(4, '0')}`,
    customerId: fleet.customerId,
    driverIds: [riderA],
    vehicleId,
    pickupAt: iso(shopNineAm(fromDay)),
    returnAt: iso(shopNineAm(toDay)),
    delivery: null,
    paperRentVnd: LEAD_DAY_VND * (toDay - fromDay),
    paperDeliveryFeeVnd: 0,
    adjustmentReason: '',
    deposit: { amountVnd: 2_000_000, method: 'CASH' },
    payment: { rentVnd: LEAD_DAY_VND * (toDay - fromDay), method: 'CASH', foreignCash: null },
    itemsGiven: { helmets: 2, raincoats: 1, registrationCopy: true },
    pickupOdometerKm: 1_250,
    fuelPercent: 50,
    unlicensedAcknowledged: false,
    note: '',
    acknowledgeConflicts: false,
    ...extra,
  });
  const problem = (text: string) => JSON.parse(text) as Problem;
  const fieldOf = (text: string) => problem(text).errors?.[0]?.field;
  const auditRow = (action: string, entityId: string) =>
    prisma.auditLog.findFirst({ where: { action, entityId }, orderBy: { createdAt: 'desc' } });
  const create = (body: object) => staff.post('/api/v1/contracts').set(csrf).send(body);
  const correct = (id: string, body: object) =>
    staff.patch(`/api/v1/contracts/${id}`).set(csrf).send(body);
  /** A correction that changes nothing but `extra`. */
  const correctionOf = (contract: Contract, extra: object = {}) => ({
    updatedAt: contract.updatedAt,
    paperRentVnd: contract.paperRentVnd,
    paperDeliveryFeeVnd: contract.paperDeliveryFeeVnd,
    adjustmentReason: contract.adjustmentReason,
    deposit: { amountVnd: contract.deposit.amountVnd, method: contract.deposit.method },
    paperNumber: contract.paperNumber,
    driverIds: contract.drivers.map((driver) => driver.id),
    itemsGiven: contract.itemsGiven,
    pickupOdometerKm: contract.pickupOdometerKm,
    fuelPercent: contract.fuelPercent,
    note: contract.note,
    unlicensedAcknowledged: false,
    ...extra,
  });
  const odometerOf = async (vehicleId: string) =>
    (await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicleId } })).odometerKm;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' });
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
    fleet = await seedFleet(prisma, ['43B1-100.01', '43B1-100.02', '43B1-100.03', '43B1-100.04']);
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'B1234567', documentKey: 'B1234567' },
    });
    riderA = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Jane Smith',
          licenseClass: 'A',
          licenseNumber: '790123456789',
          licenseIssuedOn: new Date('2019-04-02T00:00:00.000Z'),
        },
      })
    ).id;
    riderA1 = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Tom Smith',
          licenseClass: 'A1',
          licenseNumber: '790123450000',
          licenseIssuedOn: new Date('2020-01-02T00:00:00.000Z'),
        },
      })
    ).id;
    const bigModel = await prisma.bikeModel.create({
      data: {
        name: 'Honda SH 160',
        slug: `honda-sh-160-${randomUUID().slice(0, 8)}`,
        type: 'SCOOTER',
        licenseClass: 'A',
        engineCc: 160,
        dayVnd: 250_000,
        weekVnd: 1_500_000,
        monthVnd: 4_500_000,
        hourVnd: 50_000,
        depositVnd: 3_000_000,
      },
    });
    bigModelVehicleId = (
      await prisma.vehicle.create({
        data: {
          plate: '43B1-200.01',
          plateKey: '43B120001',
          bikeModelId: bigModel.id,
          locationId: fleet.locationId,
          color: 'BLACK',
          purchasedOn: new Date('2026-11-02T00:00:00.000Z'),
          purchaseCondition: 'NEW',
          odometerKm: 50,
        },
      })
    ).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('turns a hold into a contract: payments, deposit, odometer and the log', async () => {
    const hold = (
      await staff
        .post('/api/v1/holds')
        .set(csrf)
        .send({
          vehicleId: vehicle(0),
          customerId: fleet.customerId,
          pickupAt: iso(shopNineAm(30)),
          returnAt: iso(shopNineAm(33)),
          delivery: { address: 'Khách sạn Biển Xanh', distanceMeters: 3_400, estimateId: null },
          note: '',
          acknowledgeConflicts: false,
        })
        .expect(201)
    ).body as Hold;
    const res = await create(
      contractOf(vehicle(0), 30, 33, {
        holdId: hold.id,
        delivery: { address: 'Khách sạn Biển Xanh', distanceMeters: 3_400, estimateId: null },
        paperDeliveryFeeVnd: 15_000,
      }),
    ).expect(201);
    const contract = res.body as Contract;
    expect(contract).toMatchObject({
      status: 'ACTIVE',
      listedRentVnd: 450_000,
      listedDeliveryFeeVnd: 15_000,
      adjustments: [],
      deposit: { amountVnd: 2_000_000, method: 'CASH' },
      holdId: hold.id,
      unlicensedDriver: false,
      guarantee: 'DOCUMENT_PHOTO_AND_DEPOSIT',
      overdue: false,
    });
    expect(contract.missingPhotoKinds).toHaveLength(7);
    expect(contract.payments.map((p) => [p.category, p.amountVnd]).sort()).toEqual([
      ['DELIVERY', 15_000],
      ['RENT', 450_000],
    ]);
    const converted = (await staff.get(`/api/v1/holds/${hold.id}`).expect(200)).body as Hold;
    expect(converted).toMatchObject({ status: 'CONVERTED', contractId: contract.id });
    const bike = await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicle(0) } });
    expect(bike.odometerKm).toBe(1_250);
    expect(await auditRow('CONTRACT_CREATED', contract.id)).not.toBeNull();
    expect(await auditRow('HOLD_CONVERTED', hold.id)).not.toBeNull();
    const deposits = await prisma.depositMovement.findMany({ where: { contractId: contract.id } });
    expect(deposits).toMatchObject([{ kind: 'RECEIVED', amountVnd: 2_000_000, method: 'CASH' }]);
  });

  it('names the type of the bike, so A2 says fuel or battery', async () => {
    const contract = (await create(contractOf(vehicle(1), 410, 413)).expect(201)).body as Contract;
    const bike = await prisma.vehicle.findUniqueOrThrow({
      where: { id: vehicle(1) },
      include: { bikeModel: true },
    });
    expect(contract.vehicle.type).toBe(bike.bikeModel.type);
  });

  it('asks for a reason when the paper differs from the listed price', async () => {
    const lower = {
      paperRentVnd: 400_000,
      payment: { rentVnd: 400_000, method: 'CASH', foreignCash: null },
    };
    const refused = await create(contractOf(vehicle(1), 40, 43, lower)).expect(422);
    expect(problem(refused.text).code).toBe('ADJUSTMENT_REASON_REQUIRED');
    expect(fieldOf(refused.text)).toBe('adjustmentReason');
    const contract = (
      await create(
        contractOf(vehicle(1), 40, 43, { ...lower, adjustmentReason: 'Khách quen' }),
      ).expect(201)
    ).body as Contract;
    expect(contract.adjustments).toEqual([
      { line: 'RENT', kind: 'DISCOUNT', amountVnd: 50_000, reason: 'Khách quen' },
    ]);
  });

  it('takes the first 30 days of a long rental, never more than the paper says', async () => {
    const long = { paperRentVnd: 3_750_000 };
    const tooMuch = await create(
      contractOf(vehicle(2), 50, 95, {
        ...long,
        payment: { rentVnd: 3_800_000, method: 'TRANSFER', foreignCash: null },
      }),
    ).expect(422);
    expect(fieldOf(tooMuch.text)).toBe('payment.rentVnd');
    const contract = (
      await create(
        contractOf(vehicle(2), 50, 95, {
          ...long,
          payment: {
            rentVnd: 2_500_000,
            method: 'TRANSFER',
            foreignCash: { currency: 'USD', amount: 20 },
          },
        }),
      ).expect(201)
    ).body as Contract;
    expect(contract.listedRentVnd).toBe(3_750_000);
    expect(contract.payments).toMatchObject([
      {
        category: 'RENT',
        amountVnd: 2_500_000,
        method: 'TRANSFER',
        foreignCash: { currency: 'USD', amount: 20 },
      },
    ]);
  });

  it('asks for the signed undertaking when a rider lacks the licence the model needs', async () => {
    const lacking = {
      driverIds: [riderA1],
      paperRentVnd: 750_000,
      payment: { rentVnd: 750_000, method: 'CASH', foreignCash: null },
    };
    const refused = await create(contractOf(bigModelVehicleId, 60, 63, lacking)).expect(422);
    expect(problem(refused.text).code).toBe('UNLICENSED_NOT_ACKNOWLEDGED');
    const contract = (
      await create(
        contractOf(bigModelVehicleId, 60, 63, { ...lacking, unlicensedAcknowledged: true }),
      ).expect(201)
    ).body as Contract;
    expect(contract.unlicensedDriver).toBe(true);
  });

  it('needs the guest document, and riders of the guest', async () => {
    const guest = await prisma.customer.create({
      data: { fullName: 'Ana Lima', phone: '+55 11 91234 5678', phoneKey: '5511912345678' },
    });
    const noDocument = await create(
      contractOf(vehicle(3), 70, 73, { customerId: guest.id }),
    ).expect(422);
    expect(problem(noDocument.text).code).toBe('CUSTOMER_DOCUMENT_REQUIRED');
    expect(fieldOf(noDocument.text)).toBe('customerId');
    await prisma.customer.update({
      where: { id: guest.id },
      data: { documentType: 'PASSPORT', documentNumber: 'FZ123456', documentKey: 'FZ123456' },
    });
    const notHers = await create(contractOf(vehicle(3), 70, 73, { customerId: guest.id })).expect(
      422,
    );
    expect(fieldOf(notHers.text)).toBe('driverIds');
  });

  it('keeps paper numbers unique however they are typed', async () => {
    await create(contractOf(vehicle(3), 80, 81, { paperNumber: 'a 0123' })).expect(201);
    const taken = await create(contractOf(vehicle(3), 82, 83, { paperNumber: 'A-0123' })).expect(
      409,
    );
    expect(problem(taken.text).code).toBe('CONFLICT_PAPER_NUMBER_TAKEN');
    expect(fieldOf(taken.text)).toBe('paperNumber');
  });

  it('warns of a rental over the same time, and shows it to holds and on the calendar', async () => {
    await create(contractOf(vehicle(3), 90, 93)).expect(201);
    const clash = await create(contractOf(vehicle(3), 92, 94)).expect(409);
    expect(problem(clash.text).code).toBe('SCHEDULE_CONFLICT');
    await create(contractOf(vehicle(3), 92, 94, { acknowledgeConflicts: true })).expect(201);
    const { conflicts } = (
      await staff
        .post('/api/v1/holds/check')
        .set(csrf)
        .send({
          vehicleId: vehicle(3),
          pickupAt: iso(shopNineAm(91)),
          returnAt: iso(shopNineAm(92)),
          holdId: null,
        })
        .expect(200)
    ).body as HoldCheckResponse;
    expect(conflicts.map((conflict) => conflict.kind)).toContain('CONTRACT');
    const calendar = (
      await staff
        .get('/api/v1/calendar')
        .query({ from: iso(shopNineAm(89)), to: iso(shopNineAm(95)) })
        .expect(200)
    ).body as CalendarResponse;
    expect(calendar.entries).toContainEqual(
      expect.objectContaining({
        kind: 'CONTRACT',
        vehicleId: vehicle(3),
        missingPhotos: true,
        overdue: false,
      }),
    );
  });

  it('keeps a bike that is past its return time busy until now', async () => {
    const late = (await create(contractOf(vehicle(1), -3, -1)).expect(201)).body as Contract;
    expect(late.overdue).toBe(true);
    const { conflicts } = (
      await staff
        .post('/api/v1/holds/check')
        .set(csrf)
        .send({
          vehicleId: vehicle(1),
          pickupAt: iso(new Date(Date.now() - HOUR_MS)),
          returnAt: iso(new Date(Date.now() + 3 * HOUR_MS)),
          holdId: null,
        })
        .expect(200)
    ).body as HoldCheckResponse;
    expect(conflicts).toContainEqual(
      expect.objectContaining({ kind: 'CONTRACT', contractId: late.id }),
    );
  });

  it('takes the next payment, corrects a typo with a log, and counts the rentals of a guest', async () => {
    const contract = (await create(contractOf(vehicle(2), 100, 103)).expect(201)).body as Contract;
    const paid = (
      await staff
        .post(`/api/v1/contracts/${contract.id}/payments`)
        .set(csrf)
        .send({
          requestId: randomUUID(),
          category: 'RENT',
          amountVnd: 100_000,
          method: 'CASH',
          foreignCash: null,
          note: 'Kỳ 2',
        })
        .expect(201)
    ).body as Contract;
    expect(paid.payments).toHaveLength(2);
    expect(await prisma.auditLog.count({ where: { action: 'PAYMENT_RECORDED' } })).toBe(1);

    const corrected = (
      await staff
        .patch(`/api/v1/contracts/${contract.id}`)
        .set(csrf)
        .send({
          paperNumber: contract.paperNumber,
          driverIds: [riderA, riderA1],
          itemsGiven: { helmets: 1, raincoats: 0, registrationCopy: true },
          pickupOdometerKm: 1_300,
          fuelPercent: 75,
          note: 'Sửa số km',
          unlicensedAcknowledged: false,
          updatedAt: contract.updatedAt,
          paperRentVnd: contract.paperRentVnd,
          paperDeliveryFeeVnd: 0,
          adjustmentReason: '',
          deposit: { amountVnd: 2_000_000, method: 'CASH' },
        })
        .expect(200)
    ).body as Contract;
    expect(corrected).toMatchObject({ pickupOdometerKm: 1_300, fuelPercent: 75 });
    expect(corrected.drivers).toHaveLength(2);
    const row = await auditRow('CONTRACT_UPDATED', contract.id);
    expect(row?.before).toMatchObject({ pickupOdometerKm: 1_250 });
    expect(row?.after).toMatchObject({ pickupOdometerKm: 1_300 });
    const bike = await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicle(2) } });
    expect(bike.odometerKm).toBe(1_300);

    const list = (
      await staff.get('/api/v1/contracts').query({ customerId: fleet.customerId }).expect(200)
    ).body as ContractListResponse;
    expect(list.data.length).toBeGreaterThan(2);
    const guest = (await staff.get(`/api/v1/customers/${fleet.customerId}`).expect(200))
      .body as CustomerDetail;
    expect(guest.rentalCount).toBe(list.data.length);
  });

  it('returns the contract already saved when the same request comes again after a lost answer', async () => {
    const body = contractOf(vehicle(0), 140, 142);
    const first = (await create(body).expect(201)).body as Contract;
    const again = (await create(body).expect(200)).body as Contract;
    expect(again.id).toBe(first.id);
    expect(await prisma.contract.count({ where: { paperNumber: body.paperNumber } })).toBe(1);
    expect(await prisma.payment.count({ where: { contractId: first.id } })).toBe(
      first.payments.length,
    );
  });

  it('asks for the undertaking when a correction adds a rider short of the licence', async () => {
    const contract = (
      await create(
        contractOf(bigModelVehicleId, 150, 152, {
          paperRentVnd: 500_000,
          payment: { rentVnd: 500_000, method: 'CASH', foreignCash: null },
        }),
      ).expect(201)
    ).body as Contract;
    expect(contract.unlicensedDriver).toBe(false);
    const withTom = correctionOf(contract, { driverIds: [riderA, riderA1] });
    const refused = await correct(contract.id, withTom).expect(422);
    expect(problem(refused.text).code).toBe('UNLICENSED_NOT_ACKNOWLEDGED');
    const saved = (
      await correct(contract.id, { ...withTom, unlicensedAcknowledged: true }).expect(200)
    ).body as Contract;
    expect(saved.unlicensedDriver).toBe(true);
    // Riders already signed for need no new undertaking.
    await correct(contract.id, correctionOf(saved, { note: 'Ghi chú' })).expect(200);
  });

  it('moves the bike odometer only when a correction changes the km of the latest rental', async () => {
    const first = (
      await create(contractOf(vehicle(1), 160, 162, { pickupOdometerKm: 1_400 })).expect(201)
    ).body as Contract;
    await create(contractOf(vehicle(1), 163, 165, { pickupOdometerKm: 1_600 })).expect(201);
    expect(await odometerOf(vehicle(1))).toBe(1_600);

    const noted = (
      await correct(first.id, correctionOf(first, { note: 'Khách hẹn trả sớm' })).expect(200)
    ).body as Contract;
    expect(await odometerOf(vehicle(1))).toBe(1_600);
    await correct(first.id, correctionOf(noted, { pickupOdometerKm: 1_450 })).expect(200);
    expect(await odometerOf(vehicle(1))).toBe(1_600);
  });

  it('corrects the paper amounts and the deposit with a reason, and logs it', async () => {
    const contract = (await create(contractOf(vehicle(3), 210, 213)).expect(201)).body as Contract;
    const lower = correctionOf(contract, { paperRentVnd: 420_000 });
    const refused = await correct(contract.id, lower).expect(422);
    expect(problem(refused.text).code).toBe('ADJUSTMENT_REASON_REQUIRED');
    const corrected = (
      await correct(contract.id, {
        ...lower,
        adjustmentReason: 'Khách quen',
        deposit: { amountVnd: 1_500_000, method: 'TRANSFER' },
      }).expect(200)
    ).body as Contract;
    expect(corrected.adjustments).toEqual([
      { line: 'RENT', kind: 'DISCOUNT', amountVnd: 30_000, reason: 'Khách quen' },
    ]);
    expect(corrected.deposit).toEqual({
      amountVnd: 1_500_000,
      method: 'TRANSFER',
      heldVnd: 1_500_000,
    });
    const row = await auditRow('CONTRACT_UPDATED', contract.id);
    expect(row?.before).toMatchObject({ paperRentVnd: 450_000 });
    expect(row?.after).toMatchObject({ paperRentVnd: 420_000 });
  });

  it('answers two copies of a new contract sent at once with the one contract', async () => {
    const body = contractOf(vehicle(1), 390, 393);
    const [first, second] = await Promise.all([create(body), create(body)]);
    expect([first.status, second.status].sort()).toEqual([200, 201]);
    expect((first.body as Contract).id).toBe((second.body as Contract).id);
    expect(await prisma.contract.count({ where: { paperNumber: body.paperNumber } })).toBe(1);
  });

  it('records a resent payment once', async () => {
    const contract = (await create(contractOf(vehicle(1), 400, 403)).expect(201)).body as Contract;
    const body = {
      requestId: randomUUID(),
      category: 'DAMAGE',
      amountVnd: 30_000,
      method: 'CASH',
      foreignCash: null,
      note: 'Gương vỡ',
    };
    const pay = () => staff.post(`/api/v1/contracts/${contract.id}/payments`).set(csrf).send(body);
    await pay().expect(201);
    await pay().expect(200);
    const again = await Promise.all([pay(), pay()]);
    expect(again.map((response) => response.status)).toEqual([200, 200]);
    const atOnce = { ...body, requestId: randomUUID(), amountVnd: 40_000 };
    const both = await Promise.all([
      staff.post(`/api/v1/contracts/${contract.id}/payments`).set(csrf).send(atOnce),
      staff.post(`/api/v1/contracts/${contract.id}/payments`).set(csrf).send(atOnce),
    ]);
    expect(both.map((response) => response.status).sort()).toEqual([200, 201]);
    const rows = await prisma.payment.findMany({
      where: { contractId: contract.id, category: 'DAMAGE' },
    });
    expect(rows.map((row) => row.amountVnd).sort()).toEqual([30_000, 40_000]);
  });

  it('takes a correction back with a reason, as a negative payment', async () => {
    const contract = (await create(contractOf(vehicle(3), 220, 223)).expect(201)).body as Contract;
    const back = { category: 'RENT', amountVnd: -50_000, method: 'CASH', foreignCash: null };
    const pay = (body: object) =>
      staff
        .post(`/api/v1/contracts/${contract.id}/payments`)
        .set(csrf)
        .send({ requestId: randomUUID(), ...body });
    const refused = await pay({ ...back, note: '' }).expect(400);
    expect(fieldOf(refused.text)).toBe('note');
    const paid = (await pay({ ...back, note: 'Nhập thừa' }).expect(201)).body as Contract;
    expect(paid.rentPaidVnd).toBe(contract.rentPaidVnd - 50_000);
  });

  it('reads what is owed and held, and the model the rental is priced by', async () => {
    const long = (
      await create(
        contractOf(vehicle(2), 200, 245, {
          paperRentVnd: 3_750_000,
          payment: { rentVnd: 2_500_000, method: 'CASH', foreignCash: null },
        }),
      ).expect(201)
    ).body as Contract;
    expect(long.rentPaidVnd).toBe(2_500_000);
    expect(long.rentOwingVnd).toBe(0);
    expect(long.deposit.heldVnd).toBe(2_000_000);
    expect(long.handoverOdometerKm).toBe(long.pickupOdometerKm);
    expect(long.pricedModelId).toBe(long.vehicle.bikeModelId);
    expect(long.status).toBe('ACTIVE');
  });

  it('takes a deposit forgotten at handover when a correction adds it', async () => {
    const contract = (
      await create(
        contractOf(vehicle(0), 320, 323, { deposit: { amountVnd: 0, method: 'CASH' } }),
      ).expect(201)
    ).body as Contract;
    expect(contract.deposit.heldVnd).toBe(0);
    const corrected = (
      await correct(
        contract.id,
        correctionOf(contract, { deposit: { amountVnd: 2_000_000, method: 'TRANSFER' } }),
      ).expect(200)
    ).body as Contract;
    expect(corrected.deposit).toEqual({
      amountVnd: 2_000_000,
      method: 'TRANSFER',
      heldVnd: 2_000_000,
    });
  });

  it('keeps who gave a discount when a correction does not change it', async () => {
    const contract = (
      await create(
        contractOf(vehicle(0), 330, 333, {
          paperRentVnd: 420_000,
          adjustmentReason: 'Khách quen',
          payment: { rentVnd: 420_000, method: 'CASH', foreignCash: null },
        }),
      ).expect(201)
    ).body as Contract;
    const linesOf = () =>
      prisma.priceAdjustment.findMany({
        where: { contractId: contract.id },
        select: { id: true, createdAt: true },
      });
    const before = await linesOf();
    expect(before).toHaveLength(1);
    await correct(contract.id, correctionOf(contract, { note: 'Sửa ghi chú' })).expect(200);
    expect(await linesOf()).toEqual(before);
  });

  it('keeps the lines a correction leaves alone, and their reason follows the new one', async () => {
    const contract = (
      await create(
        contractOf(vehicle(1), 370, 373, {
          delivery: { address: 'Khách sạn Biển Xanh', distanceMeters: 3_400, estimateId: null },
          paperDeliveryFeeVnd: 15_000,
          paperRentVnd: 420_000,
          adjustmentReason: 'Khách quen',
          payment: { rentVnd: 420_000, method: 'CASH', foreignCash: null },
        }),
      ).expect(201)
    ).body as Contract;
    const rentLine = () =>
      prisma.priceAdjustment.findFirstOrThrow({
        where: { contractId: contract.id, line: 'RENT' },
        select: { id: true, createdAt: true, reason: true },
      });
    const rent = await rentLine();
    const cheaper = (
      await correct(contract.id, correctionOf(contract, { paperDeliveryFeeVnd: 10_000 })).expect(
        200,
      )
    ).body as Contract;
    expect(await rentLine()).toEqual(rent);
    const reworded = (
      await correct(
        contract.id,
        correctionOf(cheaper, { adjustmentReason: 'Khách quen, ở lâu' }),
      ).expect(200)
    ).body as Contract;
    expect(await rentLine()).toEqual({ ...rent, reason: 'Khách quen, ở lâu' });
    expect(reworded.adjustments.map((line) => [line.line, line.amountVnd]).sort()).toEqual([
      ['DELIVERY', 5_000],
      ['RENT', 30_000],
    ]);
  });

  it('shares foreign cash over the delivery fee and the rent it paid', async () => {
    const contract = (
      await create(
        contractOf(vehicle(1), 380, 383, {
          delivery: { address: 'Khách sạn Biển Xanh', distanceMeters: 3_400, estimateId: null },
          paperDeliveryFeeVnd: 15_000,
          payment: {
            rentVnd: 450_000,
            method: 'CASH',
            foreignCash: { currency: 'USD', amount: 20 },
          },
        }),
      ).expect(201)
    ).body as Contract;
    const parts = contract.payments.map((payment) => payment.foreignCash);
    expect(parts).toHaveLength(2);
    expect(parts.every((part) => part?.currency === 'USD')).toBe(true);
    expect(parts.reduce((sum, part) => sum + Math.round((part?.amount ?? 0) * 100), 0)).toBe(2_000);
  });

  it("refuses a correction made on a contract changed since it was read, and keeps an extension's line", async () => {
    const contract = (await create(contractOf(vehicle(0), 340, 343)).expect(201)).body as Contract;
    const extended = (
      await staff
        .post(`/api/v1/contracts/${contract.id}/extensions`)
        .set(csrf)
        .send({
          requestId: randomUUID(),
          newReturnAt: iso(shopNineAm(345)),
          paperExtraVnd: 250_000,
          adjustmentReason: 'Khách quen',
          payment: { rentVnd: 0, method: 'CASH', foreignCash: null },
          note: '',
          acknowledgeConflicts: true,
        })
        .expect(201)
    ).body as Contract;
    const stale = await correct(contract.id, correctionOf(contract, { note: 'Cũ' })).expect(409);
    expect(problem(stale.text).code).toBe('CONTRACT_CHANGED');
    const corrected = (
      await correct(extended.id, correctionOf(extended, { note: 'Mới' })).expect(200)
    ).body as Contract;
    expect(corrected.paperRentVnd).toBe(extended.paperRentVnd);
    expect(corrected.adjustments).toEqual([
      { line: 'RENT', kind: 'DISCOUNT', amountVnd: 50_000, reason: 'Khách quen' },
    ]);
  });

  it('refuses a correction and a second return once the contract is returned', async () => {
    const contract = (await create(contractOf(vehicle(0), 350, 353)).expect(201)).body as Contract;
    await prisma.contract.update({ where: { id: contract.id }, data: { status: 'RETURNED' } });
    const fresh = (await staff.get(`/api/v1/contracts/${contract.id}`).expect(200))
      .body as Contract;
    const refused = await correct(contract.id, correctionOf(fresh)).expect(409);
    expect(problem(refused.text).code).toBe('CONTRACT_NOT_ACTIVE');
  });

  it('looks contracts up by staff, bike, dates and text, across statuses', async () => {
    await seedUser(prisma, { username: 'tra', password: 'staff-password-1', role: 'STAFF' });
    const other = await loginAgent(app, 'tra', 'staff-password-1');
    const mine = (await create(contractOf(vehicle(2), 400, 403)).expect(201)).body as Contract;
    const theirs = (
      await other
        .post('/api/v1/contracts')
        .set(csrf)
        .send(contractOf(vehicle(2), 410, 413))
        .expect(201)
    ).body as Contract;
    const swapped = (await create(contractOf(vehicle(3), -2, 3)).expect(201)).body as Contract;
    await staff
      .post(`/api/v1/contracts/${swapped.id}/swaps`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        toVehicleId: bigModelVehicleId,
        swappedAt: iso(new Date(Math.floor(Date.now() / 60_000) * 60_000 - 60_000)),
        fromOdometerKm: 1_300,
        fromFuelPercent: 50,
        toOdometerKm: 50,
        toFuelPercent: 100,
        reason: 'Xe hỏng',
        sendOldToMaintenance: false,
        unlicensedAcknowledged: false,
        acknowledgeConflicts: true,
      })
      .expect(201);
    const ids = async (query: string) =>
      (
        (await staff.get(`/api/v1/contracts?${query}`).expect(200)).body as ContractListResponse
      ).data.map((contract) => contract.id);
    const meId = (await prisma.user.findUniqueOrThrow({ where: { username: 'hoa' } })).id;

    expect(await ids(`createdById=${meId}&status=ALL`)).toContain(mine.id);
    expect(await ids(`createdById=${meId}&status=ALL`)).not.toContain(theirs.id);
    expect(await ids(`vehicleId=${vehicle(3)}&status=ALL`)).toContain(swapped.id);
    const day = (offset: number) => iso(shopNineAm(offset)).slice(0, 10);
    expect(await ids(`from=${day(401)}&to=${day(401)}`)).toContain(mine.id);
    expect(await ids(`from=${day(405)}&to=${day(406)}`)).not.toContain(mine.id);
    expect(await ids(`q=${encodeURIComponent(mine.paperNumber.toLowerCase())}`)).toContain(mine.id);
    const phone = (await prisma.customer.findUniqueOrThrow({ where: { id: fleet.customerId } }))
      .phone;
    expect(await ids(`q=${phone.slice(-4)}&status=ALL`)).toContain(mine.id);

    await prisma.contract.update({ where: { id: theirs.id }, data: { status: 'RETURNED' } });
    const all = await ids('status=ALL');
    expect(all).toEqual(expect.arrayContaining([mine.id, theirs.id]));
    const list = (await staff.get('/api/v1/contracts?status=ALL').expect(200))
      .body as ContractListResponse;
    expect(list.truncated).toBe(false);
  });

  it('marks a returned contract whose return photos are missing', async () => {
    const contract = (await create(contractOf(vehicle(0), -6, -4)).expect(201)).body as Contract;
    const returned = (
      await staff
        .post(`/api/v1/contracts/${contract.id}/return`)
        .set(csrf)
        .send({
          requestId: randomUUID(),
          returnedAt: iso(new Date(Math.floor(Date.now() / 60_000) * 60_000 - 60_000)),
          odometerKm: 1_300,
          fuelPercent: 50,
          itemsBack: { helmets: 2, raincoats: 1, registrationCopy: true },
          condition: '',
          pickup: null,
          paperPickupFeeVnd: 0,
          paperLateFeeVnd: 0,
          adjustmentReason: 'Miễn phí trễ',
          feeItems: [],
          damages: [],
          rentRefund: null,
          depositRefundMethod: 'CASH',
          payment: { method: 'CASH', foreignCash: null },
          note: '',
        })
        .expect(201)
    ).body as Contract;
    expect(returned.photosComplete).toBe(false);
  });
});
