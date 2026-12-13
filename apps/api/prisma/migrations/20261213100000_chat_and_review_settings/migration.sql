-- Chat channels and the Google review link in the shop settings; the WeChat QR as a shop photo
-- (Phase 1b plan 1).

-- AlterEnum
ALTER TYPE "PhotoKind" ADD VALUE 'WECHAT_QR';

-- AlterEnum
ALTER TYPE "PhotoOwnerType" ADD VALUE 'SHOP';

-- AlterTable
ALTER TABLE "shop_settings" ADD COLUMN     "chat_channels" JSONB,
ADD COLUMN     "google_review_url" TEXT NOT NULL DEFAULT '';

