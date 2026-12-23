-- Phase 2 plan 3: a Vietnamese back translation beside the draft of ko, zh, ja and fr.
-- AlterTable
ALTER TABLE "article_translations" ADD COLUMN "back_translation" TEXT,
ADD COLUMN "back_translation_revision" INTEGER;
