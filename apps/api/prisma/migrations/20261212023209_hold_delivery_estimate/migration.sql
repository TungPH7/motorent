-- AlterTable
ALTER TABLE "holds" ADD COLUMN     "delivery_estimate_id" TEXT;

-- AddForeignKey
ALTER TABLE "holds" ADD CONSTRAINT "holds_delivery_estimate_id_fkey" FOREIGN KEY ("delivery_estimate_id") REFERENCES "delivery_estimates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
