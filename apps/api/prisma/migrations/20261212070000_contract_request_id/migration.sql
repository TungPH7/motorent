-- AlterTable
ALTER TABLE "contracts" ADD COLUMN     "request_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "contracts_request_id_key" ON "contracts"("request_id");

