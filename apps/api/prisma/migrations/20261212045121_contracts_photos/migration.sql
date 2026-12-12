-- CreateEnum
CREATE TYPE "ContractStatus" AS ENUM ('ACTIVE');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'TRANSFER');

-- CreateEnum
CREATE TYPE "PaymentCategory" AS ENUM ('RENT', 'DELIVERY');

-- CreateEnum
CREATE TYPE "AdjustmentKind" AS ENUM ('DISCOUNT', 'SURCHARGE');

-- CreateEnum
CREATE TYPE "AdjustmentLine" AS ENUM ('RENT', 'DELIVERY');

-- CreateEnum
CREATE TYPE "GuaranteeType" AS ENUM ('DOCUMENT_PHOTO_AND_DEPOSIT');

-- CreateEnum
CREATE TYPE "DepositMovementKind" AS ENUM ('RECEIVED');

-- CreateEnum
CREATE TYPE "PhotoKind" AS ENUM ('CONTRACT_PAGE', 'IDENTITY_DOCUMENT', 'VEHICLE_FRONT', 'VEHICLE_REAR', 'VEHICLE_LEFT', 'VEHICLE_RIGHT', 'ODOMETER', 'DRIVER_LICENSE', 'BIKE_MODEL');

-- CreateEnum
CREATE TYPE "PhotoOwnerType" AS ENUM ('CONTRACT', 'DRIVER', 'BIKE_MODEL');

-- AlterTable
ALTER TABLE "holds" ADD COLUMN     "contract_id" TEXT;

-- CreateTable
CREATE TABLE "contracts" (
    "id" TEXT NOT NULL,
    "paper_number" TEXT NOT NULL,
    "paper_number_key" TEXT NOT NULL,
    "status" "ContractStatus" NOT NULL DEFAULT 'ACTIVE',
    "location_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "vehicle_id" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "pickup_at" TIMESTAMP(3) NOT NULL,
    "return_at" TIMESTAMP(3) NOT NULL,
    "delivery_address" TEXT,
    "delivery_distance_meters" INTEGER,
    "delivery_routed_distance_meters" INTEGER,
    "delivery_estimate_id" TEXT,
    "listed_rent_vnd" INTEGER NOT NULL,
    "listed_delivery_fee_vnd" INTEGER NOT NULL,
    "paper_rent_vnd" INTEGER NOT NULL,
    "paper_delivery_fee_vnd" INTEGER NOT NULL,
    "adjustment_reason" TEXT NOT NULL DEFAULT '',
    "helmets" INTEGER NOT NULL,
    "raincoats" INTEGER NOT NULL,
    "registration_copy" BOOLEAN NOT NULL,
    "pickup_odometer_km" INTEGER NOT NULL,
    "fuel_percent" INTEGER NOT NULL,
    "unlicensed_driver" BOOLEAN NOT NULL,
    "guarantee" "GuaranteeType" NOT NULL DEFAULT 'DOCUMENT_PHOTO_AND_DEPOSIT',
    "note" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_drivers" (
    "contract_id" TEXT NOT NULL,
    "driver_id" TEXT NOT NULL,

    CONSTRAINT "contract_drivers_pkey" PRIMARY KEY ("contract_id","driver_id")
);

-- CreateTable
CREATE TABLE "price_adjustments" (
    "id" TEXT NOT NULL,
    "contract_id" TEXT NOT NULL,
    "line" "AdjustmentLine" NOT NULL,
    "kind" "AdjustmentKind" NOT NULL,
    "amount_vnd" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "contract_id" TEXT NOT NULL,
    "category" "PaymentCategory" NOT NULL,
    "amount_vnd" INTEGER NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "foreign_currency" TEXT,
    "foreign_amount" DECIMAL(12,2),
    "note" TEXT NOT NULL DEFAULT '',
    "received_by_id" TEXT NOT NULL,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deposit_movements" (
    "id" TEXT NOT NULL,
    "contract_id" TEXT NOT NULL,
    "kind" "DepositMovementKind" NOT NULL,
    "amount_vnd" INTEGER NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "by_id" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deposit_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photos" (
    "id" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "kind" "PhotoKind" NOT NULL,
    "owner_type" "PhotoOwnerType" NOT NULL,
    "owner_id" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "taken_at" TIMESTAMP(3),
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploaded_by_id" TEXT NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contracts_paper_number_key_key" ON "contracts"("paper_number_key");

-- CreateIndex
CREATE INDEX "contracts_vehicle_id_pickup_at_idx" ON "contracts"("vehicle_id", "pickup_at");

-- CreateIndex
CREATE INDEX "contracts_status_return_at_idx" ON "contracts"("status", "return_at");

-- CreateIndex
CREATE INDEX "contracts_customer_id_idx" ON "contracts"("customer_id");

-- CreateIndex
CREATE INDEX "contract_drivers_driver_id_idx" ON "contract_drivers"("driver_id");

-- CreateIndex
CREATE INDEX "price_adjustments_contract_id_idx" ON "price_adjustments"("contract_id");

-- CreateIndex
CREATE INDEX "price_adjustments_created_by_id_created_at_idx" ON "price_adjustments"("created_by_id", "created_at");

-- CreateIndex
CREATE INDEX "payments_contract_id_idx" ON "payments"("contract_id");

-- CreateIndex
CREATE INDEX "payments_received_at_idx" ON "payments"("received_at");

-- CreateIndex
CREATE INDEX "deposit_movements_contract_id_idx" ON "deposit_movements"("contract_id");

-- CreateIndex
CREATE UNIQUE INDEX "photos_client_id_key" ON "photos"("client_id");

-- CreateIndex
CREATE UNIQUE INDEX "photos_storage_key_key" ON "photos"("storage_key");

-- CreateIndex
CREATE INDEX "photos_owner_type_owner_id_idx" ON "photos"("owner_type", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "holds_contract_id_key" ON "holds"("contract_id");

-- AddForeignKey
ALTER TABLE "holds" ADD CONSTRAINT "holds_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_delivery_estimate_id_fkey" FOREIGN KEY ("delivery_estimate_id") REFERENCES "delivery_estimates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_drivers" ADD CONSTRAINT "contract_drivers_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_drivers" ADD CONSTRAINT "contract_drivers_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "drivers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_adjustments" ADD CONSTRAINT "price_adjustments_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_adjustments" ADD CONSTRAINT "price_adjustments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_received_by_id_fkey" FOREIGN KEY ("received_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_movements" ADD CONSTRAINT "deposit_movements_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_movements" ADD CONSTRAINT "deposit_movements_by_id_fkey" FOREIGN KEY ("by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photos" ADD CONSTRAINT "photos_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

