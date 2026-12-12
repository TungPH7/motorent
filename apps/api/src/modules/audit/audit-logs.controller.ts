import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  auditLogQuerySchema,
  type AuditLogPage,
  type AuditLogQuery,
} from '@motorent/contracts/audit';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { AuditLogsService } from './audit-logs.service';

/** Nhật ký (ADM-AUDIT01): the owner reads the log; staff get 403. */
@ApiTags('Audit log')
@ApiCookieAuth()
@Controller({ path: 'audit-logs', version: '1' })
export class AuditLogsController {
  constructor(private readonly logs: AuditLogsService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'AuditLog'))
  @ApiOperation({
    summary: 'The log, newest first, 50 rows a page; filter by person, record, action, days.',
  })
  list(
    @Query(new ZodValidationPipe(auditLogQuerySchema)) query: AuditLogQuery,
  ): Promise<AuditLogPage> {
    return this.logs.list(query);
  }
}
