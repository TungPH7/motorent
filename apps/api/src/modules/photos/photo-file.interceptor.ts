import {
  Injectable,
  PayloadTooLargeException,
  type CallHandler,
  type ExecutionContext,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PHOTO_MAX_BYTES } from '@motorent/contracts/photos';
import type { Observable } from 'rxjs';
import { photoTooLarge } from './photos.rules';

/** Reads the `file` part into memory, at most PHOTO_MAX_BYTES; a larger one is PHOTO_TOO_LARGE. */
@Injectable()
export class PhotoFileInterceptor extends FileInterceptor('file', {
  limits: { fileSize: PHOTO_MAX_BYTES, files: 1 },
}) {
  override async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    try {
      return await super.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) throw photoTooLarge();
      throw error;
    }
  }
}
