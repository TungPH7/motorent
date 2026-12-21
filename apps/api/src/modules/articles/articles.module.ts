import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { ArticlePublishingService } from './article-publishing.service';
import { ArticlesController } from './articles.controller';
import { ArticlesService } from './articles.service';
import { ShopValuesService } from './shop-values.service';

@Module({
  imports: [SettingsModule],
  controllers: [ArticlesController],
  providers: [ArticlesService, ArticlePublishingService, ShopValuesService],
  exports: [ArticlesService],
})
export class ArticlesModule {}
