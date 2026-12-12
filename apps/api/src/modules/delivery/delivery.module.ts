import { Module } from '@nestjs/common';
import { DeliveryController } from './delivery.controller';
import { DeliveryService } from './delivery.service';
import { distanceServiceProvider } from './distance.provider';

@Module({
  controllers: [DeliveryController],
  providers: [DeliveryService, distanceServiceProvider],
})
export class DeliveryModule {}
