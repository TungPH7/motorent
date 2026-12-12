import { Module } from '@nestjs/common';
import { CaslModule } from '../authz/casl.module';
import { StorageModule } from '../storage/storage.module';
import { PhotosController } from './photos.controller';
import { PhotosService } from './photos.service';

@Module({
  imports: [StorageModule, CaslModule],
  controllers: [PhotosController],
  providers: [PhotosService],
})
export class PhotosModule {}
