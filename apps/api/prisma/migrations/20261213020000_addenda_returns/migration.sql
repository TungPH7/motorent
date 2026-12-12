-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AdjustmentLine" ADD VALUE 'LATE_FEE';
ALTER TYPE "AdjustmentLine" ADD VALUE 'PICKUP';

-- AlterEnum
ALTER TYPE "ContractStatus" ADD VALUE 'RETURNED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DepositMovementKind" ADD VALUE 'DEDUCTED';
ALTER TYPE "DepositMovementKind" ADD VALUE 'REFUNDED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PaymentCategory" ADD VALUE 'LATE_FEE';
ALTER TYPE "PaymentCategory" ADD VALUE 'PICKUP';
ALTER TYPE "PaymentCategory" ADD VALUE 'DAMAGE';

-- AlterEnum
ALTER TYPE "PaymentMethod" ADD VALUE 'DEPOSIT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PhotoKind" ADD VALUE 'DAMAGE';
ALTER TYPE "PhotoKind" ADD VALUE 'MESSAGE';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PhotoOwnerType" ADD VALUE 'RETURN';
ALTER TYPE "PhotoOwnerType" ADD VALUE 'SWAP_OLD';
ALTER TYPE "PhotoOwnerType" ADD VALUE 'SWAP_NEW';
ALTER TYPE "PhotoOwnerType" ADD VALUE 'EXTENSION';

-- AlterTable
-- Existing rentals are priced by the model of the bike they are on (no swaps existed before).
ALTER TABLE "contracts" ADD COLUMN     "priced_model_id" TEXT;
UPDATE "contracts" c SET "priced_model_id" = v."bike_model_id" FROM "vehicles" v WHERE v."id" = c."vehicle_id";
ALTER TABLE "contracts" ALTER COLUMN "priced_model_id" SET NOT NULL;

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "fee_item_id" TEXT;

-- AlterTable
ALTER TABLE "price_adjustments" ADD COLUMN     "extension_id" TEXT;

-- CreateTable
CREATE TABLE "contract_extensions" (
    "id" TEXT NOT NULL,
    "request_id" UUID NOT NULL,
    "contract_id" TEXT NOT NULL,
    "previous_return_at" TIMESTAMP(3) NOT NULL,
    "new_return_at" TIMESTAMP(3) NOT NULL,
    "listed_extra_vnd" INTEGER NOT NULL,
    "paper_extra_vnd" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contract_extensions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_swaps" (
    "id" TEXT NOT NULL,
    "request_id" UUID NOT NULL,
    "contract_id" TEXT NOT NULL,
    "from_vehicle_id" TEXT NOT NULL,
    "to_vehicle_id" TEXT NOT NULL,
    "swapped_at" TIMESTAMP(3) NOT NULL,
    "from_odometer_km" INTEGER NOT NULL,
    "from_fuel_percent" INTEGER NOT NULL,
    "to_odometer_km" INTEGER NOT NULL,
    "to_fuel_percent" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vehicle_swaps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_returns" (
    "id" TEXT NOT NULL,
    "request_id" UUID NOT NULL,
    "contract_id" TEXT NOT NULL,
    "returned_at" TIMESTAMP(3) NOT NULL,
    "odometer_km" INTEGER NOT NULL,
    "fuel_percent" INTEGER NOT NULL,
    "helmets_back" INTEGER NOT NULL,
    "raincoats_back" INTEGER NOT NULL,
    "registration_copy_back" BOOLEAN NOT NULL,
    "condition" TEXT NOT NULL DEFAULT '',
    "pickup_address" TEXT,
    "pickup_distance_meters" INTEGER,
    "pickup_routed_distance_meters" INTEGER,
    "pickup_estimate_id" TEXT,
    "listed_late_fee_vnd" INTEGER NOT NULL,
    "paper_late_fee_vnd" INTEGER NOT NULL,
    "listed_pickup_fee_vnd" INTEGER NOT NULL,
    "paper_pickup_fee_vnd" INTEGER NOT NULL,
    "deposit_refund_vnd" INTEGER NOT NULL,
    "deposit_refund_method" "PaymentMethod" NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contract_returns_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contract_extensions_request_id_key" ON "contract_extensions"("request_id");

-- CreateIndex
CREATE INDEX "contract_extensions_contract_id_idx" ON "contract_extensions"("contract_id");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_swaps_request_id_key" ON "vehicle_swaps"("request_id");

-- CreateIndex
CREATE INDEX "vehicle_swaps_contract_id_idx" ON "vehicle_swaps"("contract_id");

-- CreateIndex
CREATE INDEX "vehicle_swaps_from_vehicle_id_idx" ON "vehicle_swaps"("from_vehicle_id");

-- CreateIndex
CREATE INDEX "vehicle_swaps_to_vehicle_id_idx" ON "vehicle_swaps"("to_vehicle_id");

-- CreateIndex
CREATE UNIQUE INDEX "contract_returns_request_id_key" ON "contract_returns"("request_id");

-- CreateIndex
CREATE UNIQUE INDEX "contract_returns_contract_id_key" ON "contract_returns"("contract_id");

-- CreateIndex
CREATE INDEX "contract_returns_returned_at_idx" ON "contract_returns"("returned_at");

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_priced_model_id_fkey" FOREIGN KEY ("priced_model_id") REFERENCES "bike_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_adjustments" ADD CONSTRAINT "price_adjustments_extension_id_fkey" FOREIGN KEY ("extension_id") REFERENCES "contract_extensions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_fee_item_id_fkey" FOREIGN KEY ("fee_item_id") REFERENCES "fee_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_extensions" ADD CONSTRAINT "contract_extensions_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_extensions" ADD CONSTRAINT "contract_extensions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_swaps" ADD CONSTRAINT "vehicle_swaps_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_swaps" ADD CONSTRAINT "vehicle_swaps_from_vehicle_id_fkey" FOREIGN KEY ("from_vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_swaps" ADD CONSTRAINT "vehicle_swaps_to_vehicle_id_fkey" FOREIGN KEY ("to_vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_swaps" ADD CONSTRAINT "vehicle_swaps_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_returns" ADD CONSTRAINT "contract_returns_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_returns" ADD CONSTRAINT "contract_returns_pickup_estimate_id_fkey" FOREIGN KEY ("pickup_estimate_id") REFERENCES "delivery_estimates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_returns" ADD CONSTRAINT "contract_returns_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

