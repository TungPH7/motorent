import { Body, Controller, Get, HttpStatus, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  contractListQuerySchema,
  createContractRequestSchema,
  updateContractRequestSchema,
  type Contract,
  type ContractListQuery,
  type ContractListResponse,
  type CreateContractRequest,
  type UpdateContractRequest,
} from '@motorent/contracts/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { ContractsService } from './contracts.service';

/** Contracts (ADM-RENT01–03): the paper contract entered at handover, owner and staff. */
@ApiTags('Contracts')
@ApiCookieAuth()
@Controller({ path: 'contracts', version: '1' })
export class ContractsController {
  constructor(private readonly contracts: ContractsService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'Contract'))
  @ApiOperation({ summary: 'Rentals under way, the next return first; optionally of one guest.' })
  list(
    @Query(new ZodValidationPipe(contractListQuerySchema)) query: ContractListQuery,
  ): Promise<ContractListResponse> {
    return this.contracts.list(query);
  }

  @Get(':id')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Contract'))
  @ApiOperation({ summary: 'One contract, with its money and the photos still missing.' })
  get(@Param('id') id: string): Promise<Contract> {
    return this.contracts.get(id);
  }

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'Contract'))
  @ApiOperation({
    summary:
      'Enter a paper contract (201); the same requestId again returns it (200). ' +
      '409 SCHEDULE_CONFLICT unless a clash was confirmed, ' +
      '422 when a reason, the guest document or the rider undertaking is missing.',
  })
  async create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createContractRequestSchema)) body: CreateContractRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Contract> {
    const saved = await this.contracts.create(actor.userId, body);
    response.status(saved.created ? HttpStatus.CREATED : HttpStatus.OK);
    return saved.contract;
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Contract'))
  @ApiOperation({ summary: 'Correct what was mistyped (never times, bike or money); logged.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateContractRequestSchema)) body: UpdateContractRequest,
  ): Promise<Contract> {
    return this.contracts.update(actor.userId, id, body);
  }
}
