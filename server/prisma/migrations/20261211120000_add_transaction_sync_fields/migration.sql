-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN "idempotencyKey" VARCHAR(128),
ADD COLUMN "syncOrigin" VARCHAR(32),
ADD COLUMN "syncedAt" TIMESTAMPTZ(0);

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_idempotencyKey_key" ON "Transaction"("idempotencyKey");
