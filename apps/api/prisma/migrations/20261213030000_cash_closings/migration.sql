-- CreateTable
CREATE TABLE "cash_closings" (
    "id" TEXT NOT NULL,
    "request_id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "from_at" TIMESTAMP(3),
    "until_at" TIMESTAMP(3) NOT NULL,
    "cash_payments_vnd" INTEGER NOT NULL,
    "deposits_received_vnd" INTEGER NOT NULL,
    "deposits_refunded_vnd" INTEGER NOT NULL,
    "expected_vnd" INTEGER NOT NULL,
    "foreign_cash" JSONB NOT NULL,
    "counted_vnd" INTEGER NOT NULL,
    "difference_vnd" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "submitted_at" TIMESTAMP(3) NOT NULL,
    "confirmed_by_id" TEXT,
    "confirmed_at" TIMESTAMP(3),

    CONSTRAINT "cash_closings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cash_closings_request_id_key" ON "cash_closings"("request_id");

-- CreateIndex
CREATE INDEX "cash_closings_user_id_until_at_idx" ON "cash_closings"("user_id", "until_at");

-- CreateIndex
CREATE INDEX "cash_closings_confirmed_at_idx" ON "cash_closings"("confirmed_at");

-- AddForeignKey
ALTER TABLE "cash_closings" ADD CONSTRAINT "cash_closings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_closings" ADD CONSTRAINT "cash_closings_confirmed_by_id_fkey" FOREIGN KEY ("confirmed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
