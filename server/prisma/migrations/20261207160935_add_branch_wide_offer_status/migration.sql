-- DropIndex
DROP INDEX "TransactionItem_branchWideOfferId_idx";

-- AlterTable
ALTER TABLE "BranchWideOfferBranch" ADD COLUMN     "branchOfferStatus" "OfferStatusType" NOT NULL DEFAULT 'ENABLED';
