import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  revenueQuerySchema,
  revenueRangeQuerySchema,
  type AdjustmentList,
  type RevenuePaymentList,
  type RevenueQuery,
  type RevenueRangeQuery,
  type RevenueResponse,
} from '@motorent/contracts/revenue';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { RevenueService } from './revenue.service';

/** Doanh thu (ADM-REV01): the owner's only; staff get 403 (spec §6.3.4, §6.8). */
@ApiTags('Revenue')
@ApiCookieAuth()
@Controller({ path: 'revenue', version: '1' })
export class RevenueController {
  constructor(private readonly revenue: RevenueService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'Revenue'))
  @ApiOperation({ summary: 'Revenue by day, month or year, by bike and by who took it.' })
  summary(
    @Query(new ZodValidationPipe(revenueQuerySchema)) query: RevenueQuery,
  ): Promise<RevenueResponse> {
    return this.revenue.summary(query);
  }

  @Get('payments')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Revenue'))
  @ApiOperation({ summary: 'The payments of a range of shop days, for the CSV export.' })
  payments(
    @Query(new ZodValidationPipe(revenueRangeQuerySchema)) query: RevenueRangeQuery,
  ): Promise<RevenuePaymentList> {
    return this.revenue.payments(query);
  }

  @Get('adjustments')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Revenue'))
  @ApiOperation({ summary: 'Discounts, surcharges and money given back in a range.' })
  adjustments(
    @Query(new ZodValidationPipe(revenueRangeQuerySchema)) query: RevenueRangeQuery,
  ): Promise<AdjustmentList> {
    return this.revenue.adjustments(query);
  }
}
