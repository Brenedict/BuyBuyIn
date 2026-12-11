ALTER TYPE "TransactionStatusType" ADD VALUE 'PENDING';

ALTER TABLE "Transaction"
ADD COLUMN "xenditInvoiceId" TEXT,
ADD COLUMN "xenditInvoiceUrl" TEXT;

CREATE UNIQUE INDEX "Transaction_xenditInvoiceId_key"
ON "Transaction"("xenditInvoiceId");