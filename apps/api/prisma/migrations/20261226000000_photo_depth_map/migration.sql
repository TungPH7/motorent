-- AlterTable
ALTER TABLE "photos" ADD COLUMN "depth_storage_key" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "photos_depth_storage_key_key" ON "photos"("depth_storage_key");
