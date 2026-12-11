-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('ELECTRIC', 'SCOOTER', 'MANUAL');

-- CreateEnum
CREATE TYPE "LicenseClass" AS ENUM ('NONE', 'A1', 'A');

-- CreateEnum
CREATE TYPE "TechnicalStatus" AS ENUM ('AVAILABLE', 'IN_MAINTENANCE');

-- CreateEnum
CREATE TYPE "PurchaseCondition" AS ENUM ('NEW', 'USED');

-- CreateTable
CREATE TABLE "locations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bike_models" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "VehicleType" NOT NULL,
    "license_class" "LicenseClass" NOT NULL,
    "engine_cc" INTEGER,
    "motor_watts" INTEGER,
    "top_speed_kmh" INTEGER,
    "storage_liters" INTEGER,
    "seat_height_mm" INTEGER,
    "weight_kg" INTEGER,
    "range_km" INTEGER,
    "day_vnd" INTEGER NOT NULL,
    "week_vnd" INTEGER NOT NULL,
    "month_vnd" INTEGER NOT NULL,
    "hour_vnd" INTEGER NOT NULL,
    "deposit_vnd" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bike_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicles" (
    "id" TEXT NOT NULL,
    "plate" TEXT NOT NULL,
    "plate_key" TEXT NOT NULL,
    "bike_model_id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "purchased_on" DATE NOT NULL,
    "purchase_condition" "PurchaseCondition" NOT NULL,
    "warranty_until" DATE,
    "odometer_km" INTEGER NOT NULL,
    "technical_status" "TechnicalStatus" NOT NULL DEFAULT 'AVAILABLE',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_items" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amount_vnd" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fee_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shop_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "shop_name" TEXT NOT NULL DEFAULT '',
    "short_name" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "opening_hours" JSONB,
    "delivery_free_meters" INTEGER NOT NULL,
    "delivery_fee_per_km_vnd" INTEGER NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shop_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_plate_key_key" ON "vehicles"("plate_key");

-- CreateIndex
CREATE INDEX "vehicles_bike_model_id_idx" ON "vehicles"("bike_model_id");

-- CreateIndex
CREATE INDEX "vehicles_location_id_idx" ON "vehicles"("location_id");

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_bike_model_id_fkey" FOREIGN KEY ("bike_model_id") REFERENCES "bike_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
