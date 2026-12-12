import { Body, Controller, Get, HttpStatus, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  contractListQuerySchema,
  createContractRequestSchema,
  extendContractRequestSchema,
  returnContractRequestSchema,
  swapVehicleRequestSchema,
  updateContractRequestSchema,
  type Contract,
  type ContractListQuery,
  type ContractListResponse,
  type CreateContractRequest,
  type ExtendContractRequest,
  type ReturnContractRequest,
  type SwapVehicleRequest,
  type UpdateContractRequest,
} from '@motorent/contracts/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { ContractsService, type SavedContract } from './contracts.service';
import { ExtensionsService } from './extensions.service';
import { ReturnsService } from './returns.service';
import { SwapsService } from './swaps.service';

/** 201 for a new record, 200 when the same request was saved before. */
function answer(saved: SavedContract, response: Response): Contract {
  response.status(saved.created ? HttpStatus.CREATED : HttpStatus.OK);
  return saved.contract;
}

/**
 * Contracts (ADM-RENT01–06): the paper contract entered at handover, its addenda (an extension, a
 * bike swap) and its return record, owner and staff.
 */
@ApiTags('Contracts')
@ApiCookieAuth()
@Controller({ path: 'contracts', version: '1' })
export class ContractsController {
  constructor(
    private readonly contracts: ContractsService,
    private readonly extensions: ExtensionsService,
    private readonly swaps: SwapsService,
    private readonly returns: ReturnsService,
  ) {}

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
    return answer(await this.contracts.create(actor.userId, body), response);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Contract'))
  @ApiOperation({
    summary:
      'Correct what was mistyped, the paper amounts and deposit included (never the times or ' +
      'the bike); logged. 409 CONTRACT_NOT_ACTIVE once returned.',
  })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateContractRequestSchema)) body: UpdateContractRequest,
  ): Promise<Contract> {
    return this.contracts.update(actor.userId, id, body);
  }

  @Post(':id/extensions')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Contract'))
  @ApiOperation({
    summary:
      'Extend the rental (addendum, 201); the same requestId again returns it (200). ' +
      '409 SCHEDULE_CONFLICT unless confirmed, 409 CONTRACT_NOT_ACTIVE, ' +
      '422 EXTENSION_NOT_LATER or a missing reason.',
  })
  async extend(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(extendContractRequestSchema)) body: ExtendContractRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Contract> {
    return answer(await this.extensions.extend(actor.userId, id, body), response);
  }

  @Post(':id/swaps')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Contract'))
  @ApiOperation({
    summary:
      'Hand over another bike (addendum, 201); the same requestId again returns it (200). ' +
      '409 SCHEDULE_CONFLICT unless confirmed, 409 CONTRACT_NOT_ACTIVE, 422 SWAP_SAME_VEHICLE, ' +
      'TIME_OUT_OF_RANGE, ODOMETER_BELOW_HANDOVER or a missing undertaking.',
  })
  async swap(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(swapVehicleRequestSchema)) body: SwapVehicleRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Contract> {
    return answer(await this.swaps.swap(actor.userId, id, body), response);
  }

  @Post(':id/return')
  @CheckPolicies((ability) => ability.can(Action.Update, 'Contract'))
  @ApiOperation({
    summary:
      'Take the bike back: fees from the deposit, the rest refunded (201); the same requestId ' +
      'again returns it (200). 409 CONTRACT_NOT_ACTIVE, 422 TIME_OUT_OF_RANGE, ' +
      'ODOMETER_BELOW_HANDOVER, FEE_ITEM_INACTIVE or a missing reason.',
  })
  async takeBack(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(returnContractRequestSchema)) body: ReturnContractRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Contract> {
    return answer(await this.returns.return(actor.userId, id, body), response);
  }
}
