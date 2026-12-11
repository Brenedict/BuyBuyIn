// BuyBuyin Shared Imports
import { computeSubscriptionCost, getAllowedBranches, type SubscriptionPlan } from "@buybuyin/shared/subscription/plans";
import type { RoleType } from "@buybuyin/shared/prisma/enums";
import type {
    PaymentMethodUpsertSchemaType,
    SubscriptionPlanCreateSchemaType,
} from "@buybuyin/shared/schema/subscription";

// Config
import prisma from "../config/prisma.config";

// Models
import BusinessModel from "../models/business.model";
import BranchModel from "../models/branch.model";
import UserModel from "../models/user.model";
import SubscriptionModel from "../models/subscription.model";
import BusinessSubscriptionModel from "../models/businessSubscription.model";
import BusinessPaymentMethodModel from "../models/businessPaymentMethod.model";

// Utils
import { HttpError } from "../utils/error.util";

// Adds `months` calendar months to a date (used to compute the subscription expiry).
const addMonths = (date: Date, months: number): Date => {
    const result = new Date(date);
    result.setMonth(result.getMonth() + months);
    return result;
};

// Derives a unique packageType identifier from a plan name.
// e.g. "Enterprise +" -> "ENTERPRISE", or "ENTERPRISE_2" when already taken.
const generatePackageType = async (packageName: string): Promise<string> => {
    const root =
        packageName
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "") || "PLAN";

    let candidate = root;
    let suffix = 2;
    while (await SubscriptionModel.getByPackageType(candidate)) {
        candidate = `${root}_${suffix}`;
        suffix += 1;
    }
    return candidate;
};

const toPlanEntry = (plan: SubscriptionPlan): SubscriptionPlan => plan;

export default {
    // Lists all subscription plans stored in the DB.
    async getPlans(): Promise<SubscriptionPlan[]> {
        const plans = await SubscriptionModel.getAll();
        return plans.map(toPlanEntry);
    },

    // Fetches a single plan by id (SUPER ADMIN plan edit/delete popups).
    async getPlanById(id: number): Promise<SubscriptionPlan | null> {
        const plan = await SubscriptionModel.getById(id);
        return plan ? toPlanEntry(plan) : null;
    },

    // Guards that a business-scoped request stays inside the requestor's own business.
    assertSameBusiness(targetBusinessId: number, requestorBusinessId?: number | null) {
        if (requestorBusinessId === undefined || requestorBusinessId === null) return;
        if (targetBusinessId !== requestorBusinessId) {
            throw new HttpError(403, "Business does not belong to you");
        }
    },

    // Returns the business's latest subscription if it is still active, otherwise null.
    async getActiveSubscriptionForBusiness(businessId: number) {
        const row = await BusinessSubscriptionModel.getLatestByBusiness(businessId);
        if (!row || !row.subscription || row.isDisabled) return null;

        const expiresAt = addMonths(row.dateApplied, row.subscription.duration);
        if (expiresAt <= new Date()) return null;

        return {
            id: row.id,
            dateApplied: row.dateApplied,
            additionalBranches: row.additionalBranches,
            totalCost: row.totalCost,
            hqAdminLimit: row.hqAdminLimit,
            branchManagerLimit: row.branchManagerLimit,
            cashierLimit: row.cashierLimit,
            packageType: row.subscription.packageType,
            packageName: row.subscription.packageName,
            duration: row.subscription.duration,
            numberBranches: row.subscription.numberBranches,
            baseCost: row.subscription.baseCost,
            additionalBranchCost: row.subscription.additionalBranchCost,
            expiresAt,
            isDisabled: row.isDisabled,
            autoRenew: row.autoRenew,
        };
    },

    // Returns the business's latest subscription row (active or expired), so it can be renewed.
    async getLatestSubscriptionForBusiness(businessId: number) {
        const row = await BusinessSubscriptionModel.getLatestByBusiness(businessId);
        if (!row || !row.subscription) return null;

        const expiresAt = addMonths(row.dateApplied, row.subscription.duration);

        return {
            id: row.id,
            dateApplied: row.dateApplied,
            additionalBranches: row.additionalBranches,
            totalCost: row.totalCost,
            hqAdminLimit: row.hqAdminLimit,
            branchManagerLimit: row.branchManagerLimit,
            cashierLimit: row.cashierLimit,
            packageType: row.subscription.packageType,
            packageName: row.subscription.packageName,
            duration: row.subscription.duration,
            numberBranches: row.subscription.numberBranches,
            baseCost: row.subscription.baseCost,
            additionalBranchCost: row.subscription.additionalBranchCost,
            expiresAt,
            isActive: !row.isDisabled && expiresAt > new Date(),
            isDisabled: row.isDisabled,
            autoRenew: row.autoRenew,
        };
    },

    // Throws unless the business currently holds a valid (non-expired) subscription.
    async assertActiveSubscription(businessId: number) {
        const active = await this.getActiveSubscriptionForBusiness(businessId);
        if (!active) {
            throw new HttpError(400, "Business has no active subscription");
        }
        return active;
    },

    // Lists every business with its latest subscription and whether it is currently active.
    // Used by the SUPER ADMIN subscriptions page.
    async listBusinessSubscriptions() {
        const businesses = await prisma.business.findMany({
            orderBy: { name: "asc" },
            include: {
                businessSubscriptions: {
                    orderBy: { dateApplied: "desc" },
                    take: 1,
                    include: {
                        subscription: {
                            select: {
                                packageType: true,
                                packageName: true,
                                duration: true,
                                numberBranches: true,
                                baseCost: true,
                                additionalBranchCost: true,
                            },
                        },
                    },
                },
            },
        });

        return businesses.map((b) => {
            const row = b.businessSubscriptions[0];
            let subscription: null | {
                id: number;
                dateApplied: Date;
                additionalBranches: number;
                totalCost: number;
                hqAdminLimit: number;
                branchManagerLimit: number;
                cashierLimit: number;
                packageType: string;
                packageName: string;
                duration: number;
                numberBranches: number;
                baseCost: number;
                additionalBranchCost: number;
                expiresAt: Date;
                isDisabled: boolean;
                autoRenew: boolean;
            } = null;
            let isActive = false;

            if (row && row.subscription) {
                const expiresAt = addMonths(row.dateApplied, row.subscription.duration);
                isActive = !row.isDisabled && expiresAt > new Date();
                subscription = {
                    id: row.id,
                    dateApplied: row.dateApplied,
                    additionalBranches: row.additionalBranches,
                    totalCost: row.totalCost,
                    hqAdminLimit: row.hqAdminLimit,
                    branchManagerLimit: row.branchManagerLimit,
                    cashierLimit: row.cashierLimit,
                    packageType: row.subscription.packageType,
                    packageName: row.subscription.packageName,
                    duration: row.subscription.duration,
                    numberBranches: row.subscription.numberBranches,
                    baseCost: row.subscription.baseCost,
                    additionalBranchCost: row.subscription.additionalBranchCost,
                    expiresAt,
                    isDisabled: row.isDisabled,
                    autoRenew: row.autoRenew,
                };
            }

            return {
                business: { id: b.id, name: b.name, location: b.location },
                subscription,
                isActive,
            };
        });
    },

    // Subscribes (or switches) a business's plan. Creates a new BusinessSubscription period row.
    async subscribe(businessId: number, subscriptionId: number, additionalBranches: number) {
        const business = await BusinessModel.getById(businessId);
        if (!business) throw new HttpError(404, "Business not found");

        const plan = await SubscriptionModel.getById(subscriptionId);
        if (!plan) throw new HttpError(404, "Subscription plan not found");

        return BusinessSubscriptionModel.create({
            dateApplied: new Date(),
            additionalBranches,
            totalCost: computeSubscriptionCost(plan, additionalBranches),
            hqAdminLimit: plan.hqAdminAccountLimit,
            branchManagerLimit: plan.branchManagerAccountLimit,
            cashierLimit: plan.cashierAccountLimit,
            subscriptionId: plan.id,
            businessId,
        });
    },

    // Renews the business's existing subscription for another period, reusing its current plan.
    async renew(businessId: number, additionalBranches?: number) {
        const business = await BusinessModel.getById(businessId);
        if (!business) throw new HttpError(404, "Business not found");

        const latest = await BusinessSubscriptionModel.getLatestByBusiness(businessId);
        if (!latest || !latest.subscription) {
            throw new HttpError(400, "Business has no subscription to renew");
        }

        const plan = await SubscriptionModel.getById(latest.subscriptionId as number);
        if (!plan) throw new HttpError(400, "Business plan no longer exists");

        const extraBranches = additionalBranches ?? latest.additionalBranches;

        return BusinessSubscriptionModel.create({
            dateApplied: new Date(),
            additionalBranches: extraBranches,
            totalCost: computeSubscriptionCost(plan, extraBranches),
            hqAdminLimit: plan.hqAdminAccountLimit,
            branchManagerLimit: plan.branchManagerAccountLimit,
            cashierLimit: plan.cashierAccountLimit,
            autoRenew: latest.autoRenew,
            subscriptionId: latest.subscriptionId as number,
            businessId,
        });
    },

    // Disables or re-enables the business's latest subscription without deleting its period data.
    // A disabled subscription no longer grants POS access, but it can be re-enabled.
    async setBusinessSubscriptionDisabled(businessId: number, isDisabled: boolean) {
        const latest = await BusinessSubscriptionModel.getLatestByBusiness(businessId);
        if (!latest) throw new HttpError(404, "Business has no subscription");

        return BusinessSubscriptionModel.updateStatus(latest.id, isDisabled);
    },

    // Toggles auto-renew for the business's latest subscription (HQ ADMIN, own business).
    async setAutoRenew(businessId: number, autoRenew: boolean) {
        const latest = await BusinessSubscriptionModel.getLatestByBusiness(businessId);
        if (!latest) throw new HttpError(404, "Business has no subscription");

        return BusinessSubscriptionModel.updateAutoRenew(latest.id, autoRenew);
    },

    // Switches a business to a different plan immediately (HQ ADMIN, own business).
    // Creates a new BusinessSubscription period row, preserving additional branches by default.
    async changePlan(businessId: number, subscriptionId: number, additionalBranches?: number) {
        const business = await BusinessModel.getById(businessId);
        if (!business) throw new HttpError(404, "Business not found");

        const plan = await SubscriptionModel.getById(subscriptionId);
        if (!plan) throw new HttpError(404, "Subscription plan not found");

        const latest = await BusinessSubscriptionModel.getLatestByBusiness(businessId);
        const extraBranches = additionalBranches ?? latest?.additionalBranches ?? 0;
        const allowedBranches = getAllowedBranches(plan, extraBranches);
        const currentBranches = await BranchModel.countByBusiness(businessId);

        if (currentBranches > allowedBranches) {
            throw new HttpError(
                400,
                `Selected plan allows ${allowedBranches} branch(es), but this business already has ${currentBranches}. Reduce branches or choose a larger plan.`
            );
        }

        return BusinessSubscriptionModel.create({
            dateApplied: new Date(),
            additionalBranches: extraBranches,
            totalCost: computeSubscriptionCost(plan, extraBranches),
            hqAdminLimit: plan.hqAdminAccountLimit,
            branchManagerLimit: plan.branchManagerAccountLimit,
            cashierLimit: plan.cashierAccountLimit,
            autoRenew: latest?.autoRenew ?? true,
            subscriptionId: plan.id,
            businessId,
        });
    },

    // Returns the HQ subscription page payload for the requestor's own business.
    async getHQSubscriptionPageData(businessId: number) {
        const business = await BusinessModel.getById(businessId);
        if (!business) throw new HttpError(404, "Business not found");

        const [plans, latest, branches, paymentMethod] = await Promise.all([
            SubscriptionModel.getAll(),
            this.getLatestSubscriptionForBusiness(businessId),
            BranchModel.getByBusinessId(businessId),
            BusinessPaymentMethodModel.getByBusinessId(businessId),
        ]);

        const usedBranches = branches.length;
        const allowedBranches = latest ? getAllowedBranches(latest, latest.additionalBranches) : 0;

        return {
            business: { id: business.id, name: business.name, location: business.location },
            subscription: latest,
            plans: plans.map(toPlanEntry),
            branchUsage: { usedBranches, allowedBranches },
            branches: branches.map((branch) => ({
                id: branch.id,
                location: branch.location,
                accountLimit: branch.accountLimit,
                // No per-branch subscription status exists in the schema; treat existing branches as active.
                isActive: true,
            })),
            paymentMethod: paymentMethod
                ? {
                      id: paymentMethod.id,
                      cardHolderName: paymentMethod.cardHolderName,
                      cardLast4: paymentMethod.cardLast4,
                      expirationDate: paymentMethod.expirationDate,
                      billingEmail: paymentMethod.billingEmail,
                      isDefault: paymentMethod.isDefault,
                  }
                : null,
        };
    },

    // Returns the stored payment method for a business (safe fields only).
    async getPaymentMethodForBusiness(businessId: number) {
        const business = await BusinessModel.getById(businessId);
        if (!business) throw new HttpError(404, "Business not found");

        const paymentMethod = await BusinessPaymentMethodModel.getByBusinessId(businessId);
        if (!paymentMethod) return null;

        return {
            id: paymentMethod.id,
            cardHolderName: paymentMethod.cardHolderName,
            cardLast4: paymentMethod.cardLast4,
            expirationDate: paymentMethod.expirationDate,
            billingEmail: paymentMethod.billingEmail,
            isDefault: paymentMethod.isDefault,
        };
    },

    // Stores/updates a business payment method. Only safe fields are persisted (no CVV, no full card number).
    async upsertPaymentMethod(businessId: number, payload: PaymentMethodUpsertSchemaType) {
        const business = await BusinessModel.getById(businessId);
        if (!business) throw new HttpError(404, "Business not found");

        const cardLast4 = payload.cardNumber.slice(-4);

        return BusinessPaymentMethodModel.upsertByBusinessId(businessId, {
            cardHolderName: payload.cardHolderName,
            cardLast4,
            expirationDate: payload.expirationDate,
            billingEmail: payload.billingEmail,
            isDefault: payload.isDefault,
        });
    },

    // --------------------- PLAN MANAGEMENT (SUPER ADMIN) ---------------------

    // Creates a subscription plan. packageType is auto-generated; base plans cannot be created here.
    async createPlan(payload: SubscriptionPlanCreateSchemaType) {
        const packageType = await generatePackageType(payload.packageName);

        return SubscriptionModel.create({
            packageType,
            packageName: payload.packageName.trim(),
            description: payload.description?.trim() || null,
            numberBranches: payload.numberBranches,
            baseCost: payload.baseCost,
            additionalBranchCost: payload.additionalBranchCost,
            duration: payload.duration,
            hqAdminAccountLimit: payload.hqAdminAccountLimit,
            branchManagerAccountLimit: payload.branchManagerAccountLimit,
            cashierAccountLimit: payload.cashierAccountLimit,
            isBase: false,
        });
    },

    // Updates a subscription plan (base plans may be edited, but not deleted).
    async updatePlan(id: number, payload: SubscriptionPlanCreateSchemaType) {
        const plan = await SubscriptionModel.getById(id);
        if (!plan) throw new HttpError(404, "Subscription plan not found");

        return SubscriptionModel.update(id, {
            packageName: payload.packageName.trim(),
            description: payload.description?.trim() || null,
            numberBranches: payload.numberBranches,
            baseCost: payload.baseCost,
            additionalBranchCost: payload.additionalBranchCost,
            duration: payload.duration,
            hqAdminAccountLimit: payload.hqAdminAccountLimit,
            branchManagerAccountLimit: payload.branchManagerAccountLimit,
            cashierAccountLimit: payload.cashierAccountLimit,
        });
    },

    // Deletes a subscription plan. Base plans are permanent; referenced plans cannot be removed.
    async deletePlan(id: number) {
        const plan = await SubscriptionModel.getById(id);
        if (!plan) throw new HttpError(404, "Subscription plan not found");

        if (plan.isBase) {
            throw new HttpError(400, "Base plans cannot be deleted");
        }

        const inUse = await prisma.businessSubscription.count({ where: { subscriptionId: id } });
        if (inUse > 0) {
            throw new HttpError(400, "Plan is in use by existing subscriptions");
        }

        return SubscriptionModel.delete(id);
    },

    // --------------------- LIMIT ENFORCEMENT ---------------------

    // Rejects branch creation when the business has no active subscription or has hit its branch cap.
    async enforceBranchLimit(businessId: number) {
        const active = await this.assertActiveSubscription(businessId);
        const allowedBranches = getAllowedBranches(active, active.additionalBranches);
        const currentBranches = await BranchModel.countByBusiness(businessId);

        if (currentBranches >= allowedBranches) {
            throw new HttpError(
                400,
                `Branch limit reached (${allowedBranches}). Please upgrade or renew your subscription.`
            );
        }
    },

    // Rejects account creation when the business has no active subscription or that role's cap is reached.
    async enforceAccountLimit(businessId: number, role: RoleType) {
        const active = await this.assertActiveSubscription(businessId);
        const limit =
            role === "HQADMIN" ? active.hqAdminLimit : role === "BRANCHMANAGER" ? active.branchManagerLimit : active.cashierLimit;
        const count = await UserModel.countByRoleAndBusiness(role, businessId);

        if (count >= limit) {
            throw new HttpError(
                400,
                `${role} account limit reached (${limit}). Please upgrade or renew your subscription.`
            );
        }
    },
};