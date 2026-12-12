import type { NestExpressApplication } from '@nestjs/platform-express';
import type {
  Customer,
  CustomerDetail,
  CustomerListResponse,
  Driver,
} from '@motorent/contracts/customers';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string; errors?: { field?: string }[] };

// Made-up people only: the repo is public.
const jane = {
  fullName: 'Jane Smith',
  phone: '+84 905 123 456',
  phoneHasWhatsApp: true,
  nationality: 'GB',
  documentType: 'PASSPORT',
  documentNumber: 'B1234567',
  hotel: 'Khách sạn Biển Xanh, Mỹ Khê',
  emergencyContact: 'John Smith +44 7700 900123',
};

const nameAndPhone = (fullName: string, phone: string) => ({
  fullName,
  phone,
  phoneHasWhatsApp: false,
  nationality: null,
  documentType: null,
  documentNumber: null,
  hotel: '',
  emergencyContact: '',
});

const licensedDriver = {
  fullName: 'Jane Smith',
  licenseClass: 'A',
  licenseNumber: '790123456789',
  licenseIssuedOn: '2019-04-02',
};

describe('Customers (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let staff: Agent;
  let hoaId: string;
  let janeId: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    hoaId = (
      await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' })
    ).id;
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
  });

  afterAll(async () => {
    await app.close();
  });

  const problem = (text: string) => JSON.parse(text) as Problem;
  const auditRow = (action: string, entityId: string) =>
    prisma.auditLog.findFirst({ where: { action, entityId }, orderBy: { createdAt: 'desc' } });
  const search = async (q: string) =>
    (
      (await staff.get('/api/v1/customers').query({ q }).expect(200)).body as CustomerListResponse
    ).data.map((customer) => customer.fullName);

  it('lets staff add a guest known only by name and phone, and logs who did', async () => {
    const res = await staff
      .post('/api/v1/customers')
      .set(csrf)
      .send(nameAndPhone('Tom Baker', '+61 412 345 678'))
      .expect(201);
    const customer = res.body as Customer;
    expect(customer).toMatchObject({ fullName: 'Tom Baker', documentNumber: null, hotel: '' });
    const row = await auditRow('CUSTOMER_CREATED', customer.id);
    expect(row).toMatchObject({ actorId: hoaId, entityType: 'Customer' });
  });

  it('refuses a second customer with the same passport, however it is typed', async () => {
    janeId = (
      (await staff.post('/api/v1/customers').set(csrf).send(jane).expect(201)).body as Customer
    ).id;
    const res = await staff
      .post('/api/v1/customers')
      .set(csrf)
      .send({ ...jane, fullName: 'J. Smith', documentNumber: 'b 123 4567' })
      .expect(409);
    expect(problem(res.text)).toMatchObject({
      code: 'CONFLICT_DOCUMENT_TAKEN',
      errors: [{ field: 'documentNumber' }],
    });
    await staff
      .post('/api/v1/customers')
      .set(csrf)
      .send({ ...jane, fullName: 'Nguyễn Thị Lan', documentType: 'NATIONAL_ID' })
      .expect(201);
  });

  it('finds a guest by name, by phone however it is dialled, and by document', async () => {
    expect(await search('0905 123')).toContain('Jane Smith');
    expect(await search('+84905123')).toContain('Jane Smith');
    expect(await search('b1234')).toContain('Jane Smith');
    expect(await search('smi')).toContain('Jane Smith');
    expect(await search('smi')).not.toContain('Tom Baker');
    expect(await search('')).toEqual(expect.arrayContaining(['Jane Smith', 'Tom Baker']));
  });

  it('finds a number saved as dialled at home from the +84 form a message shows', async () => {
    await staff
      .post('/api/v1/customers')
      .set(csrf)
      .send(nameAndPhone('Minh Anh', '0912 345 678'))
      .expect(201);
    expect(await search('+84 91 234 56 78')).toContain('Minh Anh');
  });

  it('lets staff correct a guest, logging before and after, and keeps passports unique', async () => {
    const res = await staff
      .put(`/api/v1/customers/${janeId}`)
      .set(csrf)
      .send({ ...jane, hotel: 'Homestay An Thượng' })
      .expect(200);
    expect((res.body as Customer).hotel).toBe('Homestay An Thượng');
    const row = await auditRow('CUSTOMER_UPDATED', janeId);
    expect(row?.before).toMatchObject({ hotel: jane.hotel });
    expect(row?.after).toMatchObject({ hotel: 'Homestay An Thượng' });

    const tom = nameAndPhone('Tom Baker', '+61 412 345 678');
    const [tomRow] = (
      (await staff.get('/api/v1/customers').query({ q: 'baker' }).expect(200))
        .body as CustomerListResponse
    ).data;
    const clash = await staff
      .put(`/api/v1/customers/${tomRow?.id}`)
      .set(csrf)
      .send({ ...tom, documentType: 'PASSPORT', documentNumber: 'B1234567' })
      .expect(409);
    expect(problem(clash.text).code).toBe('CONFLICT_DOCUMENT_TAKEN');
  });

  it('keeps the drivers of a guest: one without a licence, one with', async () => {
    await staff
      .post(`/api/v1/customers/${janeId}/drivers`)
      .set(csrf)
      .send({
        fullName: 'Tom Smith',
        licenseClass: 'NONE',
        licenseNumber: null,
        licenseIssuedOn: null,
      })
      .expect(201);
    const licensed = (
      await staff
        .post(`/api/v1/customers/${janeId}/drivers`)
        .set(csrf)
        .send(licensedDriver)
        .expect(201)
    ).body as Driver;
    expect(licensed).toMatchObject({ customerId: janeId, licenseIssuedOn: '2019-04-02' });

    const detail = (await staff.get(`/api/v1/customers/${janeId}`).expect(200))
      .body as CustomerDetail;
    expect(detail.drivers.map((driver) => driver.fullName)).toEqual(['Tom Smith', 'Jane Smith']);

    await staff
      .put(`/api/v1/drivers/${licensed.id}`)
      .set(csrf)
      .send({ ...licensedDriver, licenseClass: 'A1' })
      .expect(200);
    const row = await auditRow('DRIVER_UPDATED', licensed.id);
    expect(row?.before).toMatchObject({ licenseClass: 'A' });
    expect(row?.after).toMatchObject({ licenseClass: 'A1' });
    expect(await auditRow('DRIVER_CREATED', licensed.id)).toMatchObject({ entityType: 'Driver' });
  });

  it('asks a licensed driver for the date the licence was issued', async () => {
    const res = await staff
      .post(`/api/v1/customers/${janeId}/drivers`)
      .set(csrf)
      .send({ ...licensedDriver, licenseIssuedOn: null })
      .expect(400);
    expect(problem(res.text)).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'licenseIssuedOn' }],
    });
  });

  it('answers 404 for a customer or a driver that does not exist', async () => {
    const missing = 'cmissing0000000000000000';
    expect(problem((await owner.get(`/api/v1/customers/${missing}`).expect(404)).text).code).toBe(
      'NOT_FOUND',
    );
    await owner.put(`/api/v1/customers/${missing}`).set(csrf).send(jane).expect(404);
    await owner
      .post(`/api/v1/customers/${missing}/drivers`)
      .set(csrf)
      .send(licensedDriver)
      .expect(404);
    await owner.put(`/api/v1/drivers/${missing}`).set(csrf).send(licensedDriver).expect(404);
  });
});
