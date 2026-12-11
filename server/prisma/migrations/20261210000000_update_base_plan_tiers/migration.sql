-- Update the permanent base plans to the published subscription tiers:
--   Basic      PHP 1,999/mo, 1 branch,  +PHP 999 per extra branch, 10 accounts per role
--   Pro        PHP 4,999/mo, 5 branches, +PHP 999 per extra branch, 50 accounts per role
--   Enterprise PHP 8,999/mo, 10 branches, +PHP 999 per extra branch, 100 accounts per role
-- Account limits scale at 10 per role per included branch.
UPDATE "Subscription"
SET
    "numberBranches" = CASE "packageType"
        WHEN 'BASIC' THEN 1
        WHEN 'PRO' THEN 5
        WHEN 'ENTERPRISE' THEN 10
    END,
    "baseCost" = CASE "packageType"
        WHEN 'BASIC' THEN 1999
        WHEN 'PRO' THEN 4999
        WHEN 'ENTERPRISE' THEN 8999
    END,
    "additionalBranchCost" = 999,
    "hqAdminAccountLimit" = CASE "packageType"
        WHEN 'BASIC' THEN 10
        WHEN 'PRO' THEN 50
        WHEN 'ENTERPRISE' THEN 100
    END,
    "branchManagerAccountLimit" = CASE "packageType"
        WHEN 'BASIC' THEN 10
        WHEN 'PRO' THEN 50
        WHEN 'ENTERPRISE' THEN 100
    END,
    "cashierAccountLimit" = CASE "packageType"
        WHEN 'BASIC' THEN 10
        WHEN 'PRO' THEN 50
        WHEN 'ENTERPRISE' THEN 100
    END
WHERE "packageType" IN ('BASIC', 'PRO', 'ENTERPRISE') AND "isBase" = true;
