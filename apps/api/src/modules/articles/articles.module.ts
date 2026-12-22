import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { StorageModule } from '../storage/storage.module';
import { ArticlePublishingService } from './article-publishing.service';
import { ArticlesController } from './articles.controller';
import { ArticlesService } from './articles.service';
import { PublicArticlesController } from './public-articles.controller';
import { PublicArticlesService } from './public-articles.service';
import { ShopValuesService } from './shop-values.service';

@Module({
  imports: [SettingsModule, StorageModule],
  controllers: [ArticlesController, PublicArticlesController],
  providers: [ArticlesService, ArticlePublishingService, ShopValuesService, PublicArticlesService],
  exports: [ArticlesService],
})
export class ArticlesModule {}
