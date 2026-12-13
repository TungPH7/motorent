import { Module } from '@nestjs/common';
import { ExchangeRatesService } from './exchange-rates.service';
import { ratesSourceProvider } from './rates-source';

@Module({
  providers: [ExchangeRatesService, ratesSourceProvider],
  exports: [ExchangeRatesService],
})
export class ExchangeRatesModule {}
