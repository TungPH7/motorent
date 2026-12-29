import {
  Body,
  Controller,
  Get,
  HttpCode,
  Header,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiConsumes, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  photoColorRequestSchema,
  photoFilePartSchema,
  photoListQuerySchema,
  photoUploadFieldsSchema,
  type Photo,
  type PhotoColorRequest,
  type PhotoFilePart,
  type PhotoListQuery,
  type PhotoListResponse,
  type PhotoUploadFields,
  type PhotoView,
} from '@motorent/contracts/photos';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { DepthFileInterceptor } from './depth-file.interceptor';
import { PhotoFileInterceptor } from './photo-file.interceptor';
import { PhotosService } from './photos.service';

/** The part of multer's file the api reads; the photo stays in memory, never on disk. */
interface UploadedPhotoFile {
  buffer: Buffer;
}

/** A phone's queue sends at most this many photos a minute (a contract needs seven). */
const PHOTO_UPLOAD_LIMIT = 60;
const ONE_MINUTE_MS = 60_000;

/** Photos (§6.3.1, §6.8): taken in A2, kept in S3, never changed or removed. */
@ApiTags('Photos')
@ApiCookieAuth()
@Controller({ path: 'photos', version: '1' })
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Post()
  @UseInterceptors(PhotoFileInterceptor)
  @Throttle({ default: { limit: PHOTO_UPLOAD_LIMIT, ttl: ONE_MINUTE_MS } })
  @CheckPolicies((ability) => ability.can(Action.Create, 'Photo'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Save a JPEG photo of a contract, rider or model (201; an island picture may be PNG or WebP); the same clientId again returns it (200).',
  })
  async upload(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(photoUploadFieldsSchema)) fields: PhotoUploadFields,
    @UploadedFile() file: UploadedPhotoFile | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Photo> {
    const saved = await this.photos.upload(actor, fields, file?.buffer);
    response.status(saved.created ? HttpStatus.CREATED : HttpStatus.OK);
    return saved.photo;
  }

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'Photo'))
  @ApiOperation({ summary: 'The photos of one contract, rider or model.' })
  list(
    @CurrentUser() actor: AuthUser,
    @Query(new ZodValidationPipe(photoListQuerySchema)) query: PhotoListQuery,
  ): Promise<PhotoListResponse> {
    return this.photos.list(actor, query);
  }

  @Post(':id/view')
  @HttpCode(HttpStatus.OK)
  @CheckPolicies((ability) => ability.can(Action.Read, 'Photo'))
  @ApiOperation({
    summary: 'A short-lived link to a private photo (logged), or a model photo address.',
  })
  view(@CurrentUser() actor: AuthUser, @Param('id') id: string): Promise<PhotoView> {
    return this.photos.view(actor, id);
  }

  @Put(':id/depth')
  @UseInterceptors(DepthFileInterceptor)
  @Throttle({ default: { limit: PHOTO_UPLOAD_LIMIT, ttl: ONE_MINUTE_MS } })
  @CheckPolicies((ability) => ability.can(Action.Update, 'BikeModel'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Give a model photo its PNG depth map (owner), replacing the last.' })
  setDepthMap(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @UploadedFile() file: UploadedPhotoFile | undefined,
  ): Promise<Photo> {
    return this.photos.setDepthMap(actor, id, file?.buffer);
  }

  @Put(':id/color')
  @CheckPolicies((ability) => ability.can(Action.Update, 'BikeModel'))
  @ApiOperation({ summary: 'Say which colour a model photo shows (owner); null: every colour.' })
  setColor(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(photoColorRequestSchema)) body: PhotoColorRequest,
  ): Promise<Photo> {
    return this.photos.setColor(actor, id, body);
  }

  @Get(':id/file')
  @Header('Cache-Control', 'no-store')
  @CheckPolicies((ability) => ability.can(Action.Update, 'BikeModel'))
  @ApiOperation({ summary: 'The bytes of a model photo or of its depth map (owner).' })
  async file(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Query('part', new ZodValidationPipe(photoFilePartSchema.default('photo'))) part: PhotoFilePart,
  ): Promise<StreamableFile> {
    const { body, contentType } = await this.photos.readFile(actor, id, part);
    return new StreamableFile(body, { type: contentType, length: body.length });
  }

  @Post(':id/hide')
  @HttpCode(HttpStatus.OK)
  @CheckPolicies((ability) => ability.can(Action.Update, 'BikeModel'))
  @ApiOperation({ summary: 'Hide a model photo from the site (owner); evidence photos stay.' })
  hide(@CurrentUser() actor: AuthUser, @Param('id') id: string): Promise<Photo> {
    return this.photos.hide(actor, id);
  }
}
