import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  calendarQuerySchema,
  type CalendarQuery,
  type CalendarResponse,
} from '@motorent/contracts/calendar';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { HoldsService } from './holds.service';

/** The vehicle calendar (ADM-CAL01): rental status is read from here, never stored on a bike. */
@ApiTags('Holds')
@ApiCookieAuth()
@Controller({ path: 'calendar', version: '1' })
export class CalendarController {
  constructor(private readonly holds: HoldsService) {}

  @Get()
  @CheckPolicies(
    (ability) => ability.can(Action.Read, 'Hold') && ability.can(Action.Read, 'Vehicle'),
  )
  @ApiOperation({ summary: 'Every bike in use and its holds over [from, to), at most 62 days.' })
  get(
    @Query(new ZodValidationPipe(calendarQuerySchema)) query: CalendarQuery,
  ): Promise<CalendarResponse> {
    return this.holds.calendar(query);
  }
}
