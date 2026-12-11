-- CreateTable
CREATE TABLE "BusinessPaymentMethod" (
    "id" SERIAL NOT NULL,
    "cardHolderName" VARCHAR(256) NOT NULL,
    "cardLast4" VARCHAR(4) NOT NULL,
    "expirationDate" VARCHAR(7) NOT NULL,
    "billingEmail" VARCHAR(256) NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "businessId" INTEGER NOT NULL,

    CONSTRAINT "BusinessPaymentMethod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BusinessPaymentMethod_businessId_key" ON "BusinessPaymentMethod"("businessId");

-- AddForeignKey
ALTER TABLE "BusinessPaymentMethod" ADD CONSTRAINT "BusinessPaymentMethod_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "BusinessPaymentMethod" ALTER COLUMN "updatedAt" DROP DEFAULT;
