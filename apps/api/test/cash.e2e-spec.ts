import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { CashClosing, CashClosingList, CashPeriod } from '@motorent/contracts/cash';
import type { Contract } from '@motorent/contracts/contracts';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedFleet, type SeededFleet } from './support/seed-fleet';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string }[] };

const HOUR_MS = 3_600_000;
const iso = (date: Date) => date.toISOString();
const minuteNow = () => new Date(Math.floor(Date.now() / 60_000) * 60_000);
/** Three days of the Lead at its day price (spec §6.3.2). */
const RENT_VND = 450_000;
const DEPOSIT_VND = 2_000_000;

describe('Cash closings (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let fleet: SeededFleet;
  let rider: string;
  let paperSeq = 0;
  let vehicleSeq = 0;

  const problem = (text: string) => JSON.parse(text) as Problem;

  /** A member of staff who handed over one bike: rent and deposit taken in cash. */
  async function staffWithRental(username: string): Promise<{ agent: Agent; contract: Contract }> {
    await seedUser(prisma, { username, password: 'staff-password-1', role: 'STAFF' });
    const agent = await loginAgent(app, username, 'staff-password-1');
    const pickupAt = new Date(minuteNow().getTime() - 24 * HOUR_MS);
    const contract = (
      await agent
        .post('/api/v1/contracts')
        .set(csrf)
        .send({
          requestId: randomUUID(),
          holdId: null,
          paperNumber: `K-${(paperSeq += 1).toString().padStart(4, '0')}`,
          customerId: fleet.customerId,
          driverIds: [rider],
          vehicleId: fleet.vehicleIds[vehicleSeq++] ?? '',
          pickupAt: iso(pickupAt),
          returnAt: iso(new Date(pickupAt.getTime() + 72 * HOUR_MS)),
          delivery: null,
          paperRentVnd: RENT_VND,
          paperDeliveryFeeVnd: 0,
          adjustmentReason: '',
          deposit: { amountVnd: DEPOSIT_VND, method: 'CASH' },
          payment: { rentVnd: RENT_VND, method: 'CASH', foreignCash: null },
          itemsGiven: { helmets: 1, raincoats: 0, registrationCopy: true },
          pickupOdometerKm: 1_200,
          fuelPercent: 100,
          unlicensedAcknowledged: false,
          note: '',
          acknowledgeConflicts: true,
        })
        .expect(201)
    ).body as Contract;
    return { agent, contract };
  }

  const pay = (agent: Agent, contract: Contract, body: object) =>
    agent
      .post(`/api/v1/contracts/${contract.id}/payments`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        category: 'DAMAGE',
        method: 'CASH',
        foreignCash: null,
        note: '',
        ...body,
      })
      .expect(201);
  const current = async (agent: Agent, userId?: string) =>
    (
      await agent
        .get(`/api/v1/cash-closings/current${userId === undefined ? '' : `?userId=${userId}`}`)
        .expect(200)
    ).body as CashPeriod;
  const submit = (agent: Agent, body: object) =>
    agent.post('/api/v1/cash-closings').set(csrf).send(body);
  const closeAt = async (agent: Agent, countedOffset = 0, note = '') => {
    const period = await current(agent);
    return (
      await submit(agent, {
        requestId: randomUUID(),
        expectedVnd: period.figures.expectedVnd,
        countedVnd: period.figures.expectedVnd + countedOffset,
        note,
      }).expect(201)
    ).body as CashClosing;
  };
  /** The bike back now, everything in order unless `extra` says otherwise. */
  const returnBike = (agent: Agent, contract: Contract, extra: object = {}) =>
    agent
      .post(`/api/v1/contracts/${contract.id}/return`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        returnedAt: iso(minuteNow()),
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
        ...extra,
      })
      .expect(201);
  const userIdOf = async (username: string) =>
    (await prisma.user.findUniqueOrThrow({ where: { username } })).id;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    fleet = await seedFleet(
      prisma,
      Array.from({ length: 12 }, (_, index) => `43K1-100.${index.toString().padStart(2, '0')}`),
    );
    await prisma.customer.update({
      where: { id: fleet.customerId },
      data: { documentType: 'PASSPORT', documentNumber: 'K7654321', documentKey: 'K7654321' },
    });
    rider = (
      await prisma.driver.create({
        data: {
          customerId: fleet.customerId,
          fullName: 'Leo Brown',
          licenseClass: 'A',
          licenseNumber: '790123400002',
          licenseIssuedOn: new Date('2019-04-02T00:00:00.000Z'),
        },
      })
    ).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('shows staff what their drawer should hold', async () => {
    const { agent, contract } = await staffWithRental('hanh');
    const usd = (
      await pay(agent, contract, {
        amountVnd: 500_000,
        foreignCash: { currency: 'USD', amount: 20 },
      })
    ).body as Contract;
    await pay(agent, contract, { amountVnd: 300_000, method: 'TRANSFER' });
    const period = await current(agent);
    expect(period.from).toBeNull();
    expect(period.figures).toEqual({
      cashPaymentsVnd: RENT_VND,
      depositsReceivedVnd: DEPOSIT_VND,
      depositsRefundedVnd: 0,
      expectedVnd: RENT_VND + DEPOSIT_VND,
      foreignCash: [{ currency: 'USD', amount: '20.00', countedAsVnd: 500_000 }],
    });
    expect(period.payments.map((payment) => payment.amountVnd).sort()).toEqual([RENT_VND, 500_000]);
    expect(period.deposits).toEqual([
      expect.objectContaining({ kind: 'RECEIVED', amountVnd: DEPOSIT_VND }),
    ]);
    expect(usd.id).toBe(contract.id);
  });

  it('closes the drawer once, with a note when short; a resend is the same closing', async () => {
    const { agent } = await staffWithRental('lam');
    const period = await current(agent);
    const body = {
      requestId: randomUUID(),
      expectedVnd: period.figures.expectedVnd,
      countedVnd: period.figures.expectedVnd - 10_000,
      note: '',
    };
    const noNote = await submit(agent, body).expect(422);
    expect(problem(noNote.text).code).toBe('CASH_NOTE_REQUIRED');
    expect(problem(noNote.text).errors?.[0]?.field).toBe('note');

    const closing = (await submit(agent, { ...body, note: 'Thiếu 10k' }).expect(201))
      .body as CashClosing;
    expect(closing.differenceVnd).toBe(-10_000);
    expect(closing.confirmedBy).toBeNull();
    const again = (await submit(agent, { ...body, note: 'Thiếu 10k' }).expect(200))
      .body as CashClosing;
    expect(again.id).toBe(closing.id);
    expect(await prisma.cashClosing.count({ where: { userId: await userIdOf('lam') } })).toBe(1);

    const next = await current(agent);
    expect(next.figures.expectedVnd).toBe(0);
    expect(next.from).toBe(closing.until);
  });

  it('refuses a count made on figures that have moved', async () => {
    const { agent, contract } = await staffWithRental('minh');
    const period = await current(agent);
    await pay(agent, contract, { amountVnd: 100_000 });
    const moved = await submit(agent, {
      requestId: randomUUID(),
      expectedVnd: period.figures.expectedVnd,
      countedVnd: period.figures.expectedVnd,
      note: '',
    }).expect(409);
    expect(problem(moved.text).code).toBe('CASH_CHANGED');
  });

  it('puts a payment made right after a closing into the next one', async () => {
    const { agent, contract } = await staffWithRental('nam');
    const closing = await closeAt(agent);
    await pay(agent, contract, { amountVnd: 100_000 });
    const next = await current(agent);
    expect(next.figures.expectedVnd).toBe(100_000);
    const saved = await prisma.cashClosing.findUniqueOrThrow({ where: { id: closing.id } });
    expect(saved.expectedVnd).toBe(RENT_VND + DEPOSIT_VND);
  });

  it('takes a payment saved after a closing read into the next closing', async () => {
    const { agent, contract } = await staffWithRental('sang');
    const first = await closeAt(agent);
    // A payment stamped before the closing that only committed after the closing read the drawer.
    await prisma.payment.create({
      data: {
        contractId: contract.id,
        category: 'DAMAGE',
        amountVnd: 70_000,
        method: 'CASH',
        receivedById: await userIdOf('sang'),
        receivedAt: new Date(new Date(first.until).getTime() - 60_000),
      },
    });
    expect((await current(agent)).figures.expectedVnd).toBe(70_000);
    const second = await closeAt(agent);
    expect(second.figures.expectedVnd).toBe(70_000);
    const firstAgain = await prisma.cashClosing.findUniqueOrThrow({ where: { id: first.id } });
    expect(firstAgain.expectedVnd).toBe(RENT_VND + DEPOSIT_VND);
    expect((await current(agent)).figures.expectedVnd).toBe(0);
  });

  it('refuses a closing with nothing in it', async () => {
    await seedUser(prisma, { username: 'trinh', password: 'staff-password-1', role: 'STAFF' });
    const agent = await loginAgent(app, 'trinh', 'staff-password-1');
    const empty = await submit(agent, {
      requestId: randomUUID(),
      expectedVnd: 0,
      countedVnd: 0,
      note: '',
    }).expect(422);
    expect(problem(empty.text).code).toBe('CASH_NOTHING_TO_CLOSE');
    await submit(agent, {
      requestId: randomUUID(),
      expectedVnd: 0,
      countedVnd: 50_000,
      note: 'Tiền ai để quên trong két',
    }).expect(201);
  });

  it('lets only the owner confirm, and confirms twice the same', async () => {
    const { agent } = await staffWithRental('oanh');
    const closing = await closeAt(agent);
    await agent.post(`/api/v1/cash-closings/${closing.id}/confirm`).set(csrf).expect(403);
    const confirmed = (
      await owner.post(`/api/v1/cash-closings/${closing.id}/confirm`).set(csrf).expect(200)
    ).body as CashClosing;
    expect(confirmed.confirmedBy?.id).toBe(await userIdOf('chu'));
    const twice = (
      await owner.post(`/api/v1/cash-closings/${closing.id}/confirm`).set(csrf).expect(200)
    ).body as CashClosing;
    expect(twice.confirmedAt).toBe(confirmed.confirmedAt);
  });

  it('shows staff only their own closings and drawer', async () => {
    const { agent: phuc } = await staffWithRental('phuc');
    const { agent: quan } = await staffWithRental('quan');
    const phucClosing = await closeAt(phuc);
    await closeAt(quan);
    const quanId = await userIdOf('quan');
    const theirs = (
      await quan.get(`/api/v1/cash-closings?userId=${await userIdOf('phuc')}`).expect(200)
    ).body as CashClosingList;
    expect(theirs.data.every((closing) => closing.user.id === quanId)).toBe(true);
    await quan.get(`/api/v1/cash-closings/current?userId=${await userIdOf('phuc')}`).expect(403);
    const ownerView = await current(owner, await userIdOf('phuc'));
    expect(ownerView.from).toBe(phucClosing.until);
    const all = (await owner.get('/api/v1/cash-closings').expect(200)).body as CashClosingList;
    expect(all.data.map((closing) => closing.id)).toContain(phucClosing.id);
  });

  it("confirms the owner's own closing at once", async () => {
    const closing = await closeAt(owner, 20_000, 'Tiền lẻ để thối');
    expect(closing.confirmedBy?.id).toBe(await userIdOf('chu'));
    expect(closing.confirmedAt).not.toBeNull();
  });

  it('counts a cash give-back and a cash deposit refund against the drawer', async () => {
    const { agent, contract } = await staffWithRental('son');
    await closeAt(agent);
    await agent
      .post(`/api/v1/contracts/${contract.id}/return`)
      .set(csrf)
      .send({
        requestId: randomUUID(),
        returnedAt: iso(minuteNow()),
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
    // The owner agrees to give some rent back after the return.
    await pay(agent, contract, { category: 'RENT', amountVnd: -50_000, note: 'Trả lại' });
    const period = await current(agent);
    expect(period.figures.cashPaymentsVnd).toBe(-50_000);
    expect(period.figures.depositsRefundedVnd).toBe(DEPOSIT_VND);
    expect(period.figures.expectedVnd).toBe(-50_000 - DEPOSIT_VND);
  });

  it('balances a refund paid from cash the owner handed over', async () => {
    const { agent, contract } = await staffWithRental('kha');
    await closeAt(agent);
    await returnBike(agent, contract);
    const period = await current(agent);
    expect(period.figures.expectedVnd).toBe(-DEPOSIT_VND);
    const closing = { expectedVnd: -DEPOSIT_VND, countedVnd: 0, note: '' };
    const short = await submit(agent, { requestId: randomUUID(), ...closing }).expect(422);
    expect(problem(short.text).code).toBe('CASH_NOTE_REQUIRED');
    const balanced = (
      await submit(agent, {
        requestId: randomUUID(),
        ...closing,
        receivedFromOwnerVnd: DEPOSIT_VND,
      }).expect(201)
    ).body as CashClosing;
    expect(balanced).toMatchObject({ receivedFromOwnerVnd: DEPOSIT_VND, differenceVnd: 0 });
  });

  it('counts foreign cash paying several return charges as foreign cash only', async () => {
    const { agent, contract } = await staffWithRental('vinh');
    await closeAt(agent);
    // The deposit covers 2.000.000 đ of the lamp; the rest of it and the mirror come to 400.000 đ.
    await returnBike(agent, contract, {
      damages: [
        { description: 'Vỡ đèn', amountVnd: DEPOSIT_VND + 100_000 },
        { description: 'Gãy gương', amountVnd: 300_000 },
      ],
      payment: { method: 'CASH', foreignCash: { currency: 'USD', amount: 20 } },
    });
    const { figures } = await current(agent);
    expect(figures.cashPaymentsVnd).toBe(0);
    expect(figures.foreignCash).toEqual([
      { currency: 'USD', amount: '20.00', countedAsVnd: 400_000 },
    ]);
  });

  it("lets the owner close the drawer of someone gone, and staff no one else's", async () => {
    const { agent } = await staffWithRental('nghia');
    const goneId = await userIdOf('nghia');
    const ownerId = await userIdOf('chu');
    await submit(agent, {
      requestId: randomUUID(),
      expectedVnd: 0,
      countedVnd: 0,
      note: '',
      userId: ownerId,
    }).expect(403);
    const period = await current(owner, goneId);
    const closing = (
      await submit(owner, {
        requestId: randomUUID(),
        expectedVnd: period.figures.expectedVnd,
        countedVnd: period.figures.expectedVnd,
        note: '',
        userId: goneId,
      }).expect(201)
    ).body as CashClosing;
    expect(closing.user.id).toBe(goneId);
    expect(closing.closedBy.id).toBe(ownerId);
    expect(closing.confirmedAt).not.toBeNull();
    expect((await current(agent)).figures.expectedVnd).toBe(0);
  });
});
