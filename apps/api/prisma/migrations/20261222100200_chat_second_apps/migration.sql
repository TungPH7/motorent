-- Phase 2 plan 2a: the second chat app of each site language, chosen by the owner.
-- AlterTable
ALTER TABLE "shop_settings" ADD COLUMN     "second_apps" JSONB;
