-- Phase 2 plan 4: the holiday theme settings, null until the owner saves them.
-- AlterTable
ALTER TABLE "shop_settings" ADD COLUMN "site_themes" JSONB;
