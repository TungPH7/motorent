import { Body, Controller, Get, HttpStatus, Param, Post, Query, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  cashClosingListQuerySchema,
  cashPeriodQuerySchema,
  submitCashClosingRequestSchema,
  type CashClosing,
  type CashClosingList,
  type CashClosingListQuery,
  type CashPeriod,
  type CashPeriodQuery,
  type DepositsHeld,
  type SubmitCashClosingRequest,
} from '@motorent/contracts/cash';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { CashClosingsService, type CashActor } from './cash-closings.service';

const actorOf = (user: AuthUser): CashActor => ({ id: user.userId, role: user.role });

/** Tiền cuối ngày (ADM-CASH01): staff close their drawer, the owner confirms. */
@ApiTags('Cash closings')
@ApiCookieAuth()
@Controller({ path: 'cash-closings', version: '1' })
export class CashClosingsController {
  constructor(private readonly closings: CashClosingsService) {}

  @Get('current')
  @CheckPolicies((ability) => ability.can(Action.Read, 'CashClosing'))
  @ApiOperation({ summary: "A person's cash since their last closing; staff only their own." })
  current(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(cashPeriodQuerySchema)) query: CashPeriodQuery,
  ): Promise<CashPeriod> {
    return this.closings.current(actorOf(user), query.userId);
  }

  @Get('deposits-held')
  @CheckPolicies((ability) => ability.can(Action.Read, 'CashClosing'))
  @ApiOperation({ summary: 'The deposits the shop holds now, cash and transfer.' })
  depositsHeld(): Promise<DepositsHeld> {
    return this.closings.depositsHeld();
  }

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'CashClosing'))
  @ApiOperation({ summary: 'Closings, newest first; staff only their own.' })
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(cashClosingListQuerySchema)) query: CashClosingListQuery,
  ): Promise<CashClosingList> {
    return this.closings.list(actorOf(user), query);
  }

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'CashClosing'))
  @ApiOperation({ summary: 'Close my drawer: 201, or 200 for the same request again.' })
  async submit(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(submitCashClosingRequestSchema)) body: SubmitCashClosingRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CashClosing> {
    const saved = await this.closings.submit(actorOf(user), body);
    response.status(saved.created ? HttpStatus.CREATED : HttpStatus.OK);
    return saved.closing;
  }

  @Post(':id/confirm')
  @CheckPolicies((ability) => ability.can(Action.Update, 'CashClosing'))
  @ApiOperation({ summary: 'The owner has the money of a closing.' })
  async confirm(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CashClosing> {
    response.status(HttpStatus.OK);
    return this.closings.confirm(user.userId, id);
  }
}
