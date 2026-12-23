-- Phase 2 plan 2b: the shop's map point and its Google rating, typed by the owner.
-- AlterTable
ALTER TABLE "shop_settings" ADD COLUMN     "google_rating_tenths" SMALLINT,
ADD COLUMN     "google_review_count" INTEGER,
ADD COLUMN     "map_lat" DOUBLE PRECISION,
ADD COLUMN     "map_lng" DOUBLE PRECISION;

-- Both or neither: half a point or half a rating is never stored.
ALTER TABLE "shop_settings" ADD CONSTRAINT "shop_settings_map_point_both_or_none"
  CHECK (("map_lat" IS NULL) = ("map_lng" IS NULL));
ALTER TABLE "shop_settings" ADD CONSTRAINT "shop_settings_google_rating_both_or_none"
  CHECK (("google_rating_tenths" IS NULL) = ("google_review_count" IS NULL));
ALTER TABLE "shop_settings" ADD CONSTRAINT "shop_settings_google_rating_range"
  CHECK ("google_rating_tenths" BETWEEN 10 AND 50);
ALTER TABLE "shop_settings" ADD CONSTRAINT "shop_settings_google_review_count_min"
  CHECK ("google_review_count" >= 1);
ALTER TABLE "shop_settings" ADD CONSTRAINT "shop_settings_map_lat_range"
  CHECK ("map_lat" BETWEEN -90 AND 90);
ALTER TABLE "shop_settings" ADD CONSTRAINT "shop_settings_map_lng_range"
  CHECK ("map_lng" BETWEEN -180 AND 180);
ALTER TABLE "shop_settings" ADD CONSTRAINT "shop_settings_google_review_count_max"
  CHECK ("google_review_count" <= 1000000);
