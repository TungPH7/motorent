-- The colour of a vehicle becomes one of a fixed list, and each vehicle may state its model year.
-- Old rows hold typed words, Vietnamese or English. A word this list does not know stops the
-- migration, which names it: nothing is guessed. Correct those rows, mark the migration as rolled
-- back (`prisma migrate resolve --rolled-back 20261229100000_bike_colors_and_years`) and deploy again.

-- The whole typed text is matched, so "xanh xám" and "xanh lá" never read as "xanh". Unicode is
-- composed first, and ICU lower-cases "Đ" whatever the locale of the database.
CREATE FUNCTION pg_temp.bike_color(typed text) RETURNS text LANGUAGE sql AS $$
  SELECT CASE lower(regexp_replace(btrim(normalize(typed, NFC), E' \t\r\n'), '\s+', ' ', 'g') COLLATE "und-x-icu")
    WHEN 'xanh xám' THEN 'GREY_BLUE'
    WHEN 'grey blue' THEN 'GREY_BLUE'
    WHEN 'gray blue' THEN 'GREY_BLUE'
    WHEN 'blue grey' THEN 'GREY_BLUE'
    WHEN 'blue gray' THEN 'GREY_BLUE'
    WHEN 'grey_blue' THEN 'GREY_BLUE'
    WHEN 'xanh lá' THEN 'GREEN'
    WHEN 'xanh lá cây' THEN 'GREEN'
    WHEN 'green' THEN 'GREEN'
    WHEN 'xanh' THEN 'BLUE'
    WHEN 'xanh dương' THEN 'BLUE'
    WHEN 'blue' THEN 'BLUE'
    WHEN 'đỏ' THEN 'RED'
    WHEN 'red' THEN 'RED'
    WHEN 'trắng' THEN 'WHITE'
    WHEN 'white' THEN 'WHITE'
    WHEN 'đen' THEN 'BLACK'
    WHEN 'black' THEN 'BLACK'
    WHEN 'xám' THEN 'GREY'
    WHEN 'ghi' THEN 'GREY'
    WHEN 'grey' THEN 'GREY'
    WHEN 'gray' THEN 'GREY'
    WHEN 'bạc' THEN 'SILVER'
    WHEN 'silver' THEN 'SILVER'
    WHEN 'vàng' THEN 'YELLOW'
    WHEN 'yellow' THEN 'YELLOW'
    WHEN 'cam' THEN 'ORANGE'
    WHEN 'orange' THEN 'ORANGE'
    WHEN 'nâu' THEN 'BROWN'
    WHEN 'brown' THEN 'BROWN'
    WHEN 'hồng' THEN 'PINK'
    WHEN 'pink' THEN 'PINK'
    WHEN 'kem' THEN 'CREAM'
    WHEN 'cream' THEN 'CREAM'
  END
$$;

-- Checked before anything changes.
DO $$
DECLARE
  unknown text;
BEGIN
  SELECT string_agg(DISTINCT quote_literal("color"), ', ') INTO unknown
  FROM "vehicles"
  WHERE pg_temp.bike_color("color") IS NULL;
  IF unknown IS NOT NULL THEN
    RAISE EXCEPTION 'Unknown vehicle colours: %', unknown;
  END IF;
END
$$;

-- CreateEnum
CREATE TYPE "BikeColor" AS ENUM ('RED', 'WHITE', 'BLACK', 'GREY', 'SILVER', 'BLUE', 'GREY_BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'BROWN', 'PINK', 'CREAM');

-- AlterTable: in place, so no row loses its colour.
ALTER TABLE "vehicles"
  ALTER COLUMN "color" TYPE "BikeColor" USING pg_temp.bike_color("color")::"BikeColor",
  ADD COLUMN "model_year" INTEGER;

DROP FUNCTION pg_temp.bike_color(text);
