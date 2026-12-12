import { Body, Controller, Get, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  acknowledgeAlertRequestSchema,
  type AcknowledgeAlertRequest,
  type AlertList,
} from '@motorent/contracts/alerts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { AlertsService } from './alerts.service';

/** Alerts on Hôm nay (ADM-HOME01): everyone gets theirs, the owner the controls of §6.3.4. */
@ApiTags('Alerts')
@ApiCookieAuth()
@Controller({ path: 'alerts', version: '1' })
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'Contract'))
  @ApiOperation({ summary: 'What needs doing or checking, oldest first within each kind.' })
  list(@CurrentUser() user: AuthUser): Promise<AlertList> {
    return this.alerts.list({ id: user.userId, role: user.role });
  }

  @Post('acknowledgements')
  @CheckPolicies((ability) => ability.can(Action.Create, 'AlertAcknowledgement'))
  @ApiOperation({ summary: 'The owner saw a km mismatch: 201, or 200 when seen already.' })
  async acknowledge(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(acknowledgeAlertRequestSchema)) body: AcknowledgeAlertRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const created = await this.alerts.acknowledge(user.userId, body);
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
  }
}
