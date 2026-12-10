-- Scale base plan account limits per included branch:
--   2 HQ ADMIN, 2 BRANCH MANAGER, 5 CASHIER per branch
--   Basic      (1 branch):  2 HQ ADMIN,  2 BRANCH MANAGER,  5 CASHIER
--   Pro        (5 branches): 10 HQ ADMIN, 10 BRANCH MANAGER, 25 CASHIER
--   Enterprise (10 branches): 20 HQ ADMIN, 20 BRANCH MANAGER, 50 CASHIER
UPDATE "Subscription"
SET
    "hqAdminAccountLimit" = "numberBranches" * 2,
    "branchManagerAccountLimit" = "numberBranches" * 2,
    "cashierAccountLimit" = "numberBranches" * 5
WHERE "packageType" IN ('BASIC', 'PRO', 'ENTERPRISE') AND "isBase" = true;
