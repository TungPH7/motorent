import { Body, Controller, Param, Post, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  recordPaymentRequestSchema,
  type Contract,
  type RecordPaymentRequest,
} from '@motorent/contracts/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { answer } from './contract-answer';
import { ContractsService } from './contracts.service';

/** Payments after handover, such as the next 30-day period of a long rental (§6.3.2). */
@ApiTags('Contracts')
@ApiCookieAuth()
@Controller({ path: 'contracts', version: '1' })
export class PaymentsController {
  constructor(private readonly contracts: ContractsService) {}

  @Post(':id/payments')
  @CheckPolicies((ability) => ability.can(Action.Create, 'Payment'))
  @ApiOperation({
    summary: 'Record money taken for a contract; returns the contract (200 when resent).',
  })
  async record(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(recordPaymentRequestSchema)) body: RecordPaymentRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Contract> {
    return answer(await this.contracts.recordPayment(actor.userId, id, body), response);
  }
}
