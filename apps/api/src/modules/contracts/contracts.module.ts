import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';
import { PaymentsController } from './payments.controller';

@Module({
  imports: [SettingsModule],
  controllers: [ContractsController, PaymentsController],
  providers: [ContractsService],
  exports: [ContractsService],
})
export class ContractsModule {}
