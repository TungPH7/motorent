-- Plates are unique among bikes in use only: a retired bike keeps its plate for fine lookups,
-- and a plate that moved with the owner can go on the next bike (plan 6).

-- DropIndex
DROP INDEX "vehicles_plate_key_key";

-- AlterTable
ALTER TABLE "vehicles" ADD COLUMN     "active_plate_key" TEXT;

-- Backfill: every bike in use keeps its plate.
UPDATE "vehicles" SET "active_plate_key" = "plate_key" WHERE "is_active";

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_active_plate_key_key" ON "vehicles"("active_plate_key");

-- CreateIndex
CREATE INDEX "vehicles_plate_key_idx" ON "vehicles"("plate_key");
