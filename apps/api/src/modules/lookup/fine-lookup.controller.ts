import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  fineLookupQuerySchema,
  type FineLookupQuery,
  type FineLookupResponse,
} from '@motorent/contracts/lookup';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { FineLookupService } from './fine-lookup.service';

/** Tra phạt nguội (ADM-LOOK01): owner and staff, as it shows nothing the contract page does not. */
@ApiTags('Lookup')
@ApiCookieAuth()
@Controller({ path: 'lookup', version: '1' })
export class FineLookupController {
  constructor(private readonly fines: FineLookupService) {}

  @Get('fine')
  @CheckPolicies((ability) => ability.can(Action.Read, 'Contract'))
  @ApiOperation({ summary: 'The rental out on a plate at a moment, retired bikes included.' })
  lookup(
    @Query(new ZodValidationPipe(fineLookupQuerySchema)) query: FineLookupQuery,
  ): Promise<FineLookupResponse> {
    return this.fines.lookup(query);
  }
}
