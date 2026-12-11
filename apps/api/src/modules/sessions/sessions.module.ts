import { Module } from '@nestjs/common';
import { SessionsService } from './sessions.service';

/** Sessions on their own, so both auth and user management can revoke them without a cycle. */
@Module({
  providers: [SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}
