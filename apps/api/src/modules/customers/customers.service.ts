import { Injectable } from '@nestjs/common';
import {
  CUSTOMER_SEARCH_LIMIT,
  documentKey,
  phoneKey,
  type CreateCustomerRequest,
  type Customer,
  type CustomerDetail,
  type CustomerListResponse,
} from '@motorent/contracts/customers';
import { isUniqueViolation, notFound } from '../../common/errors/http-errors';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { customerSearchWhere, documentTaken, toCustomer, toDriver } from './customers.rules';

/** The columns a customer form writes, with the search keys derived from what was typed. */
function toData(input: CreateCustomerRequest) {
  return {
    ...input,
    phoneKey: phoneKey(input.phone),
    documentKey: input.documentNumber === null ? null : documentKey(input.documentNumber),
  };
}

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Up to a phone screen of matches, most recently changed first. */
  async list(q: string): Promise<CustomerListResponse> {
    const rows = await this.prisma.customer.findMany({
      where: customerSearchWhere(q),
      orderBy: { updatedAt: 'desc' },
      take: CUSTOMER_SEARCH_LIMIT,
    });
    return { data: rows.map(toCustomer) };
  }

  async get(id: string): Promise<CustomerDetail> {
    const row = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        drivers: { orderBy: { createdAt: 'asc' } },
        _count: { select: { contracts: true } },
      },
    });
    if (!row) throw notFound('No such customer.');
    return {
      ...toCustomer(row),
      drivers: row.drivers.map(toDriver),
      rentalCount: row._count.contracts,
    };
  }

  async create(actorId: string, input: CreateCustomerRequest): Promise<Customer> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const customer = toCustomer(await tx.customer.create({ data: toData(input) }));
        await this.audit.record(tx, {
          actorId,
          action: 'CUSTOMER_CREATED',
          entityType: 'Customer',
          entityId: customer.id,
          before: null,
          after: customer,
        });
        return customer;
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw documentTaken();
      throw error;
    }
  }

  async update(actorId: string, id: string, input: CreateCustomerRequest): Promise<Customer> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const current = await tx.customer.findUnique({ where: { id } });
        if (!current) throw notFound('No such customer.');
        const customer = toCustomer(
          await tx.customer.update({ where: { id }, data: toData(input) }),
        );
        await this.audit.record(tx, {
          actorId,
          action: 'CUSTOMER_UPDATED',
          entityType: 'Customer',
          entityId: id,
          before: toCustomer(current),
          after: customer,
        });
        return customer;
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw documentTaken();
      throw error;
    }
  }
}
