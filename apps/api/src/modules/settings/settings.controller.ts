import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  updateChatSettingsRequestSchema,
  updateMeasurementSettingsRequestSchema,
  updateThemeSettingsRequestSchema,
  updateShopSettingsRequestSchema,
  type ShopSettings,
  type UpdateChatSettingsRequest,
  type UpdateMeasurementSettingsRequest,
  type UpdateShopSettingsRequest,
  type UpdateThemeSettingsRequest,
} from '@motorent/contracts/settings';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { SettingsService } from './settings.service';

/** Shop name, contact details, opening hours and delivery pricing (ADM-SET01). */
@ApiTags('Settings')
@ApiCookieAuth()
@Controller({ path: 'settings', version: '1' })
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'ShopSettings'))
  @ApiOperation({ summary: 'The shop settings (defaults until the owner saves them).' })
  get(): Promise<ShopSettings> {
    return this.settings.get();
  }

  @Put()
  @CheckPolicies((ability) => ability.can(Action.Update, 'ShopSettings'))
  @ApiOperation({ summary: 'Replace the shop settings.' })
  update(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(updateShopSettingsRequestSchema)) body: UpdateShopSettingsRequest,
  ): Promise<ShopSettings> {
    return this.settings.update(actor.userId, body);
  }

  @Put('chat')
  @CheckPolicies((ability) => ability.can(Action.Update, 'ShopSettings'))
  @ApiOperation({ summary: 'Replace the chat channels and the Google review link.' })
  updateChat(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(updateChatSettingsRequestSchema)) body: UpdateChatSettingsRequest,
  ): Promise<ShopSettings> {
    return this.settings.updateChat(actor.userId, body);
  }

  @Put('themes')
  @CheckPolicies((ability) => ability.can(Action.Update, 'ShopSettings'))
  @ApiOperation({ summary: 'Replace the holiday theme settings.' })
  updateThemes(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(updateThemeSettingsRequestSchema)) body: UpdateThemeSettingsRequest,
  ): Promise<ShopSettings> {
    return this.settings.updateThemes(actor.userId, body);
  }

  @Put('measurement')
  @CheckPolicies((ability) => ability.can(Action.Update, 'ShopSettings'))
  @ApiOperation({ summary: 'Replace the measurement ids and the Naver verification code.' })
  updateMeasurement(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(updateMeasurementSettingsRequestSchema))
    body: UpdateMeasurementSettingsRequest,
  ): Promise<ShopSettings> {
    return this.settings.updateMeasurement(actor.userId, body);
  }
}
