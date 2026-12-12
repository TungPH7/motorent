import { Module } from '@nestjs/common';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { ContractBooksController } from './contract-books.controller';
import { ContractBooksService } from './contract-books.service';

@Module({
  controllers: [AlertsController, ContractBooksController],
  providers: [AlertsService, ContractBooksService],
})
export class AlertsModule {}
