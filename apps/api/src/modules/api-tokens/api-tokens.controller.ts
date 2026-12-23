import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createApiTokenRequestSchema,
  type ApiToken,
  type ApiTokenList,
  type CreateApiTokenRequest,
  type CreatedApiToken,
} from '@motorent/contracts/api-tokens';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { ApiTokensService } from './api-tokens.service';

/** A writer's API tokens: the owner alone makes, lists and revokes them. */
@ApiTags('Users')
@ApiCookieAuth()
@CheckPolicies((ability) => ability.can(Action.Manage, 'ApiToken'))
@Controller({ path: 'users/:id/tokens', version: '1' })
export class ApiTokensController {
  constructor(private readonly tokens: ApiTokensService) {}

  @Get()
  @ApiOperation({ summary: "A writer's tokens, newest first (never the secret)." })
  async list(@Param('id') id: string): Promise<ApiTokenList> {
    return { data: await this.tokens.list(id) };
  }

  @Post()
  @ApiOperation({ summary: 'Make a token; the secret is in this answer only.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createApiTokenRequestSchema)) body: CreateApiTokenRequest,
  ): Promise<CreatedApiToken> {
    return this.tokens.create(actor.userId, id, body.name);
  }

  @Post(':tokenId/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a token at once.' })
  revoke(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Param('tokenId') tokenId: string,
  ): Promise<ApiToken> {
    return this.tokens.revoke(actor.userId, id, tokenId);
  }
}
