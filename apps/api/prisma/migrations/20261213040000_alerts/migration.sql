-- AlterTable
ALTER TABLE "contracts" ADD COLUMN     "prior_odometer_km" INTEGER;

-- AlterTable
ALTER TABLE "vehicle_swaps" ADD COLUMN     "to_prior_odometer_km" INTEGER;

-- CreateTable
CREATE TABLE "contract_books" (
    "id" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "prefix_key" TEXT NOT NULL,
    "first_number" INTEGER NOT NULL,
    "last_number" INTEGER NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contract_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voided_paper_numbers" (
    "id" TEXT NOT NULL,
    "book_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "by_id" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voided_paper_numbers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alert_acknowledgements" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "by_id" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alert_acknowledgements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backup_runs" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "label" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "bytes" BIGINT NOT NULL,
    "finished_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backup_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contract_books_prefix_key_idx" ON "contract_books"("prefix_key");

-- CreateIndex
CREATE UNIQUE INDEX "voided_paper_numbers_book_id_number_key" ON "voided_paper_numbers"("book_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "alert_acknowledgements_kind_subject_id_key" ON "alert_acknowledgements"("kind", "subject_id");

-- CreateIndex
CREATE INDEX "backup_runs_finished_at_idx" ON "backup_runs"("finished_at");

-- AddForeignKey
ALTER TABLE "contract_books" ADD CONSTRAINT "contract_books_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voided_paper_numbers" ADD CONSTRAINT "voided_paper_numbers_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "contract_books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voided_paper_numbers" ADD CONSTRAINT "voided_paper_numbers_by_id_fkey" FOREIGN KEY ("by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alert_acknowledgements" ADD CONSTRAINT "alert_acknowledgements_by_id_fkey" FOREIGN KEY ("by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
