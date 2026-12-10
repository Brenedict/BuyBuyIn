// BuyBuyIn Shared Imports
// (plan constants were removed — plans are now DB-managed by SUPER ADMINs via the
//  `Subscription` table. Only the shared computation helpers live here.)

/**
 * A subscription plan as stored in the DB (`Subscription` table).
 * Plans are no longer hardcoded: SUPER ADMINs create/edit/delete them at runtime.
 *
 * `duration` is in months and represents the active period of a single
 * `BusinessSubscription` row. All monetary values are in PHP.
 */
export type SubscriptionPlan = {
    id: number;
    packageType: string;
    packageName: string;
    description: string | null;
    /** Number of branches included in the base plan. */
    numberBranches: number;
    /** Base cost of the plan per period. */
    baseCost: number;
    /** Additional cost per extra branch, per period. */
    additionalBranchCost: number;
    /** Active period length in months. */
    duration: number;
    /** Maximum number of HQ ADMIN accounts allowed. */
    hqAdminAccountLimit: number;
    /** Maximum number of BRANCH MANAGER accounts allowed. */
    branchManagerAccountLimit: number;
    /** Maximum number of CASHIER accounts allowed. */
    cashierAccountLimit: number;
    /** Base plans (Basic / Pro / Enterprise) are permanent and cannot be deleted. */
    isBase: boolean;
};

/**
 * Total number of branches a business is allowed to operate on a subscription.
 * Includes the plan's base branches plus any purchased additional branches.
 */
export const getAllowedBranches = (plan: Pick<SubscriptionPlan, "numberBranches">, additionalBranches: number): number =>
    plan.numberBranches + additionalBranches;

/**
 * Total cost of a subscription period.
 * = base cost + (additional branches * per-extra-branch cost).
 */
export const computeSubscriptionCost = (
    plan: Pick<SubscriptionPlan, "baseCost" | "additionalBranchCost">,
    additionalBranches: number
): number => plan.baseCost + additionalBranches * plan.additionalBranchCost;