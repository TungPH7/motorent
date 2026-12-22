-- Phase 2 plan 2a: what an article is for. A page or a bike model has at most one article.
-- CreateEnum
CREATE TYPE "SitePage" AS ENUM ('ABOUT', 'CONTACT', 'FAQ', 'TERMS', 'PRIVACY');

-- AlterTable
ALTER TABLE "articles" ADD COLUMN     "model_id" TEXT,
ADD COLUMN     "page" "SitePage";

-- CreateIndex
CREATE UNIQUE INDEX "articles_page_key" ON "articles"("page");

-- CreateIndex
CREATE UNIQUE INDEX "articles_model_id_key" ON "articles"("model_id");

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "bike_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Prisma cannot express this check: the target columns agree with the kind.
ALTER TABLE "articles" ADD CONSTRAINT articles_target_check
  CHECK ((kind = 'PAGE') = (page IS NOT NULL) AND (kind = 'MODEL') = (model_id IS NOT NULL));
