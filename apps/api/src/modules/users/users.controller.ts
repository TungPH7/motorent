import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createUserRequestSchema,
  resetPasswordRequestSchema,
  updateUserRequestSchema,
  type CreateUserRequest,
  type ResetPasswordRequest,
  type UpdateUserRequest,
  type UserListResponse,
  type UserSummary,
} from '@motorent/contracts/users';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SessionOnly } from '../../common/decorators/session-only.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { UsersService } from './users.service';

/** Account management (ADM-USER01, ADM-USER02): owner only. */
@ApiTags('Users')
@ApiCookieAuth()
@CheckPolicies((ability) => ability.can(Action.Manage, 'User'))
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'All accounts, oldest first.' })
  list(): Promise<UserListResponse> {
    return this.users.list();
  }

  @Post()
  @ApiOperation({ summary: 'Create an account.' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createUserRequestSchema)) body: CreateUserRequest,
  ): Promise<UserSummary> {
    return this.users.create(actor.userId, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename, change the role, or disable/enable an account.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserRequestSchema)) body: UpdateUserRequest,
  ): Promise<UserSummary> {
    return this.users.update(actor.userId, id, body);
  }

  @SessionOnly()
  @Post(':id/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Set a new password; signs the account out everywhere.' })
  resetPassword(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(resetPasswordRequestSchema)) body: ResetPasswordRequest,
  ): Promise<void> {
    return this.users.resetPassword(actor.userId, id, body.password);
  }
}
