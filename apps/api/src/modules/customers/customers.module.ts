import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { DriversController } from './drivers.controller';
import { DriversService } from './drivers.service';

@Module({
  controllers: [CustomersController, DriversController],
  providers: [CustomersService, DriversService],
})
export class CustomersModule {}
