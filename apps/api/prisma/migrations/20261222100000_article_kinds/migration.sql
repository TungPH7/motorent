-- Phase 2 plan 2a: articles for site pages and bike models.
-- A new enum value cannot be used in the transaction that adds it, so the values get a migration of their own.
-- AlterEnum
ALTER TYPE "ArticleKind" ADD VALUE 'PAGE';
ALTER TYPE "ArticleKind" ADD VALUE 'MODEL';
