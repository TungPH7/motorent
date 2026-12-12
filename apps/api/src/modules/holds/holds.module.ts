import { Module } from '@nestjs/common';
import { CalendarController } from './calendar.controller';
import { HoldsController } from './holds.controller';
import { HoldsService } from './holds.service';

@Module({
  controllers: [HoldsController, CalendarController],
  providers: [HoldsService],
})
export class HoldsModule {}
