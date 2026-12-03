-- Plan management: make subscription plans fully DB-driven.
-- 1. Widen packageType from the enum to text, preserving existing values.
ALTER TABLE "Subscription" ALTER COLUMN "packageType" TYPE TEXT;

-- 2. Add new plan columns (nullable initially so existing rows can be backfilled).
ALTER TABLE "Subscription"
    ADD COLUMN "description" VARCHAR(256),
    ADD COLUMN "additionalBranchCost" DOUBLE PRECISION,
    ADD COLUMN "hqAdminAccountLimit" INTEGER,
    ADD COLUMN "branchManagerAccountLimit" INTEGER,
    ADD COLUMN "cashierAccountLimit" INTEGER,
    ADD COLUMN "isBase" BOOLEAN NOT NULL DEFAULT false;

-- 3. Backfill the pre-existing base plans (previously hardcoded constants).
UPDATE "Subscription"
SET
    "additionalBranchCost" = 200,
    "hqAdminAccountLimit" = CASE "packageType"
        WHEN 'BASIC' THEN 10
        WHEN 'PRO' THEN 25
        WHEN 'ENTERPRISE' THEN 100
        ELSE "baseAccountLimit"
    END,
    "branchManagerAccountLimit" = CASE "packageType"
        WHEN 'BASIC' THEN 10
        WHEN 'PRO' THEN 25
        WHEN 'ENTERPRISE' THEN 100
        ELSE "baseAccountLimit"
    END,
    "cashierAccountLimit" = CASE "packageType"
        WHEN 'BASIC' THEN 10
        WHEN 'PRO' THEN 25
        WHEN 'ENTERPRISE' THEN 100
        ELSE "baseAccountLimit"
    END,
    "description" = 'Base BuyBuyIn subscription plan',
    "isBase" = true
WHERE "packageType" IN ('BASIC', 'PRO', 'ENTERPRISE');

-- 4. Add per-role snapshot columns on BusinessSubscription (nullable for backfill).
ALTER TABLE "BusinessSubscription"
    ADD COLUMN "hqAdminLimit" INTEGER,
    ADD COLUMN "branchManagerLimit" INTEGER,
    ADD COLUMN "cashierLimit" INTEGER;

-- 5. Backfill the snapshots from the referenced plan (falling back to the old shared limit).
UPDATE "BusinessSubscription" bs
SET
    "hqAdminLimit" = COALESCE(s."hqAdminAccountLimit", bs."totalAccountLimit"),
    "branchManagerLimit" = COALESCE(s."branchManagerAccountLimit", bs."totalAccountLimit"),
    "cashierLimit" = COALESCE(s."cashierAccountLimit", bs."totalAccountLimit")
FROM "Subscription" s
WHERE bs."subscriptionId" = s."id";

-- 6. Enforce NOT NULL on the newly added columns.
ALTER TABLE "Subscription"
    ALTER COLUMN "additionalBranchCost" SET NOT NULL,
    ALTER COLUMN "hqAdminAccountLimit" SET NOT NULL,
    ALTER COLUMN "branchManagerAccountLimit" SET NOT NULL,
    ALTER COLUMN "cashierAccountLimit" SET NOT NULL;

ALTER TABLE "BusinessSubscription"
    ALTER COLUMN "hqAdminLimit" SET NOT NULL,
    ALTER COLUMN "branchManagerLimit" SET NOT NULL,
    ALTER COLUMN "cashierLimit" SET NOT NULL;

-- 7. Drop the old shared limit columns.
ALTER TABLE "Subscription" DROP COLUMN "baseAccountLimit";
ALTER TABLE "BusinessSubscription" DROP COLUMN "totalAccountLimit";

-- 8. Align packageName length with the schema.
ALTER TABLE "Subscription" ALTER COLUMN "packageName" SET DATA TYPE VARCHAR(256);

-- 9. Enforce unique package types so auto-generated identifiers stay unique.
CREATE UNIQUE INDEX "Subscription_packageType_key" ON "Subscription"("packageType");

-- 10. Drop the now-unused enum type.
DROP TYPE "PackageType";