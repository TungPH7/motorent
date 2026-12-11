import { Global, Module } from '@nestjs/common';
import { Clock, SystemClock } from './clock';

/** Provides `Clock` to every module. */
@Global()
@Module({
  providers: [{ provide: Clock, useClass: SystemClock }],
  exports: [Clock],
})
export class ClockModule {}
