import { Controller, Get } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TodayResponse } from '@motorent/contracts/today';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { TodayService } from './today.service';

/** Today (ADM-HOME01), owner and staff. */
@ApiTags('Today')
@ApiCookieAuth()
@Controller({ path: 'today', version: '1' })
export class TodayController {
  constructor(private readonly today: TodayService) {}

  @Get()
  @CheckPolicies(
    (ability) => ability.can(Action.Read, 'Hold') && ability.can(Action.Read, 'Contract'),
  )
  @ApiOperation({ summary: 'Pick-ups and returns up to the end of tomorrow, late ones included.' })
  get(@CurrentUser() user: AuthUser): Promise<TodayResponse> {
    return this.today.today(user.role);
  }
}
