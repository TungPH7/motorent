import { Module } from '@nestjs/common';
import { FineLookupController } from './fine-lookup.controller';
import { FineLookupService } from './fine-lookup.service';

@Module({
  controllers: [FineLookupController],
  providers: [FineLookupService],
})
export class LookupModule {}
