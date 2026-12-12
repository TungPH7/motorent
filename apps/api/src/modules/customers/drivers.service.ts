import { Injectable } from '@nestjs/common';
import type { CreateDriverRequest, Driver } from '@motorent/contracts/customers';
import { notFound } from '../../common/errors/http-errors';
import { fromCalendarDate } from '../../common/lib/calendar-date';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { toDriver } from './customers.rules';

function toData(input: CreateDriverRequest) {
  return {
    ...input,
    licenseIssuedOn:
      input.licenseIssuedOn === null ? null : fromCalendarDate(input.licenseIssuedOn),
  };
}

@Injectable()
export class DriversService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  create(actorId: string, customerId: string, input: CreateDriverRequest): Promise<Driver> {
    return this.prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({ where: { id: customerId } });
      if (!customer) throw notFound('No such customer.');
      const driver = toDriver(await tx.driver.create({ data: { ...toData(input), customerId } }));
      await this.audit.record(tx, {
        actorId,
        action: 'DRIVER_CREATED',
        entityType: 'Driver',
        entityId: driver.id,
        before: null,
        after: driver,
      });
      return driver;
    });
  }

  update(actorId: string, id: string, input: CreateDriverRequest): Promise<Driver> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.driver.findUnique({ where: { id } });
      if (!current) throw notFound('No such driver.');
      const driver = toDriver(await tx.driver.update({ where: { id }, data: toData(input) }));
      await this.audit.record(tx, {
        actorId,
        action: 'DRIVER_UPDATED',
        entityType: 'Driver',
        entityId: id,
        before: toDriver(current),
        after: driver,
      });
      return driver;
    });
  }
}
