import {
  Injectable,
  PayloadTooLargeException,
  type CallHandler,
  type ExecutionContext,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DEPTH_MAP_MAX_BYTES } from '@motorent/contracts/photos';
import type { Observable } from 'rxjs';
import { depthMapFileTooLarge } from './photos.rules';

/** Reads the `file` part into memory, at most DEPTH_MAP_MAX_BYTES; more is DEPTH_MAP_TOO_LARGE. */
@Injectable()
export class DepthFileInterceptor extends FileInterceptor('file', {
  limits: { fileSize: DEPTH_MAP_MAX_BYTES, files: 1 },
}) {
  override async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    try {
      return await super.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) throw depthMapFileTooLarge();
      throw error;
    }
  }
}
