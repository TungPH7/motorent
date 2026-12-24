-- Phase 2 plan 6: measurement ids and the Naver verification code, null until the owner saves them.
-- AlterTable
ALTER TABLE "shop_settings"
  ADD COLUMN "ga4_id" TEXT,
  ADD COLUMN "ads_id" TEXT,
  ADD COLUMN "ads_chat_label" TEXT,
  ADD COLUMN "ads_call_label" TEXT,
  ADD COLUMN "naver_verification" TEXT;
