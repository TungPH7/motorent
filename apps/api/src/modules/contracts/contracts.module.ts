import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';
import { ExtensionsService } from './extensions.service';
import { ReturnsService } from './returns.service';
import { SwapsService } from './swaps.service';
import { PaymentsController } from './payments.controller';

@Module({
  imports: [SettingsModule],
  controllers: [ContractsController, PaymentsController],
  providers: [ContractsService, ExtensionsService, SwapsService, ReturnsService],
  exports: [ContractsService],
})
export class ContractsModule {}
