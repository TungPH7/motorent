-- Cash the owner hands a person in a period, and who counted the closing (the person, or the
-- owner closing for someone gone). Closings made so far were counted by their own person.
ALTER TABLE "cash_closings" ADD COLUMN "received_from_owner_vnd" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "closed_by_id" TEXT;

UPDATE "cash_closings" SET "closed_by_id" = "user_id";

ALTER TABLE "cash_closings" ALTER COLUMN "closed_by_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "cash_closings" ADD CONSTRAINT "cash_closings_closed_by_id_fkey" FOREIGN KEY ("closed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
