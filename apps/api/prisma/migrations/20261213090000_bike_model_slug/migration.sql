-- A slug per bike model: its address on the public site (Phase 1b plan 1).
ALTER TABLE "bike_models" ADD COLUMN "slug" TEXT;

-- Existing models get one from their name: no Vietnamese marks, lower case, dashes; a repeat gets
-- "-2", "-3" in the order the models were made. 55 characters leave room for that suffix.
WITH "base" AS (
  SELECT "id", "created_at",
    COALESCE(
      NULLIF(
        trim(BOTH '-' FROM left(
          regexp_replace(lower(translate("name", 'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ', 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyydAAAAAAAAAAAAAAAAAEEEEEEEEEEEIIIIIOOOOOOOOOOOOOOOOOUUUUUUUUUUUYYYYYD')), '[^a-z0-9]+', '-', 'g'),
          55
        )),
        ''
      ),
      'model'
    ) AS "slug"
  FROM "bike_models"
), "numbered" AS (
  SELECT "id", "slug", row_number() OVER (PARTITION BY "slug" ORDER BY "created_at", "id") AS "n"
  FROM "base"
)
UPDATE "bike_models" AS "model"
SET "slug" = CASE WHEN "numbered"."n" = 1 THEN "numbered"."slug" ELSE "numbered"."slug" || '-' || "numbered"."n" END
FROM "numbered"
WHERE "model"."id" = "numbered"."id";

ALTER TABLE "bike_models" ALTER COLUMN "slug" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "bike_models_slug_key" ON "bike_models"("slug");
