import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createCustomerRequestSchema,
  customerListQuerySchema,
  updateCustomerRequestSchema,
  type CreateCustomerRequest,
  type Customer,
  type CustomerDetail,
  type CustomerListQuery,
  type CustomerListResponse,
  type UpdateCustomerRequest,
} from '@motorent/contracts/customers';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { CustomersService } from './customers.service';

/** Customers (ADM-CUST01–02): owner and staff find, add and correct them. */
@ApiTags('Customers')
@ApiCookieAuth()
@Controller({ path: 'customers', version: '1' })
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'Customer'))
  @ApiOperation({ summary: 'Search by name, phone or document; the latest changed first.' })
  list(
    @Query(new ZodValidationPipe(customerListQuerySchema)) query: CustomerListQuery,
  ): Promise<CustomerListResponse> {
    return this.customers.list(query.q);
  }

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'Customer'))
  @ApiOperation({ summary: 'Add a customer; a document number belongs to one customer only.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createCustomerRequestSchema)) body: CreateCustomerRequest,
  ): Promise<Customer> {
    return this.customers.create(actor.userId, body);
  }

  @Get(':id')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Customer'))
  @ApiOperation({ summary: 'A customer with their drivers.' })
  get(@Param('id') id: string): Promise<CustomerDetail> {
    return this.customers.get(id);
  }

  @Put(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Customer'))
  @ApiOperation({ summary: 'Replace a customer.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCustomerRequestSchema)) body: UpdateCustomerRequest,
  ): Promise<Customer> {
    return this.customers.update(actor.userId, id, body);
  }
}
