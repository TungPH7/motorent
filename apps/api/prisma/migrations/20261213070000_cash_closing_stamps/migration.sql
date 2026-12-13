-- AlterTable
ALTER TABLE "deposit_movements" ADD COLUMN     "cash_closing_id" TEXT;

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "cash_closing_id" TEXT;

-- CreateIndex
CREATE INDEX "deposit_movements_by_id_cash_closing_id_idx" ON "deposit_movements"("by_id", "cash_closing_id");

-- CreateIndex
CREATE INDEX "payments_received_by_id_cash_closing_id_idx" ON "payments"("received_by_id", "cash_closing_id");

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_cash_closing_id_fkey" FOREIGN KEY ("cash_closing_id") REFERENCES "cash_closings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_movements" ADD CONSTRAINT "deposit_movements_cash_closing_id_fkey" FOREIGN KEY ("cash_closing_id") REFERENCES "cash_closings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Stamp the rows closings already counted: each cash row goes to the closing of the same person
-- whose window (from_at, until_at] holds its time (from_at null: from the start).
UPDATE "payments" AS p
SET "cash_closing_id" = c."id"
FROM "cash_closings" AS c
WHERE p."method" = 'CASH'
  AND p."received_by_id" = c."user_id"
  AND p."received_at" <= c."until_at"
  AND (c."from_at" IS NULL OR p."received_at" > c."from_at");

UPDATE "deposit_movements" AS d
SET "cash_closing_id" = c."id"
FROM "cash_closings" AS c
WHERE d."method" = 'CASH'
  AND d."kind" IN ('RECEIVED', 'REFUNDED')
  AND d."by_id" = c."user_id"
  AND d."at" <= c."until_at"
  AND (c."from_at" IS NULL OR d."at" > c."from_at");
