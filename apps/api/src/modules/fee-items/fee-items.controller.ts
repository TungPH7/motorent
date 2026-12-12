import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createFeeItemRequestSchema,
  updateFeeItemRequestSchema,
  type CreateFeeItemRequest,
  type FeeItem,
  type FeeItemListResponse,
  type UpdateFeeItemRequest,
} from '@motorent/contracts/fee-items';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { FeeItemsService } from './fee-items.service';

/** The owner's fee table (ADM-SET02): everyone reads it, the owner sets it. */
@ApiTags('Fee items')
@ApiCookieAuth()
@Controller({ path: 'fee-items', version: '1' })
export class FeeItemsController {
  constructor(private readonly feeItems: FeeItemsService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'FeeItem'))
  @ApiOperation({ summary: 'The whole fee table, in use or not, oldest first.' })
  list(): Promise<FeeItemListResponse> {
    return this.feeItems.list();
  }

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'FeeItem'))
  @ApiOperation({ summary: 'Add a fee.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createFeeItemRequestSchema)) body: CreateFeeItemRequest,
  ): Promise<FeeItem> {
    return this.feeItems.create(actor.userId, body);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can(Action.Update, 'FeeItem'))
  @ApiOperation({ summary: 'Change a fee, or stop/resume using it.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateFeeItemRequestSchema)) body: UpdateFeeItemRequest,
  ): Promise<FeeItem> {
    return this.feeItems.update(actor.userId, id, body);
  }
}
