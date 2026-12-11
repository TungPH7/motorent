import { Module } from '@nestjs/common';
import { BikeModelsController } from './bike-models.controller';
import { BikeModelsService } from './bike-models.service';
import { FleetController } from './fleet.controller';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';

@Module({
  controllers: [FleetController, BikeModelsController, VehiclesController],
  providers: [BikeModelsService, VehiclesService],
})
export class FleetModule {}
