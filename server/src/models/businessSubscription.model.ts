import type { BusinessSubscription } from "@buybuyin/shared/prisma/client";

import prisma from "../config/prisma.config";

export type BusinessSubscriptionCreateData = {
    dateApplied: Date;
    additionalBranches: number;
    totalCost: number;
    hqAdminLimit: number;
    branchManagerLimit: number;
    cashierLimit: number;
    autoRenew?: boolean;
    subscriptionId: number;
    businessId: number;
};

export default {
    // Fetches the most recently applied subscription row for a business, with its plan.
    async getLatestByBusiness(businessId: number) {
        return prisma.businessSubscription.findFirst({
            where: { businessId },
            orderBy: { dateApplied: "desc" },
            include: {
                subscription: {
                    select: {
                        id: true,
                        packageType: true,
                        packageName: true,
                        description: true,
                        duration: true,
                        numberBranches: true,
                        baseCost: true,
                        additionalBranchCost: true,
                        hqAdminAccountLimit: true,
                        branchManagerAccountLimit: true,
                        cashierAccountLimit: true,
                        isBase: true,
                    },
                },
            },
        });
    },

    async create(data: BusinessSubscriptionCreateData): Promise<BusinessSubscription> {
        return prisma.businessSubscription.create({ data });
    },

    // Disables or re-enables a subscription row without deleting its period data.
    async updateStatus(id: number, isDisabled: boolean): Promise<BusinessSubscription> {
        return prisma.businessSubscription.update({ where: { id }, data: { isDisabled } });
    },

    // Toggles auto-renew on a subscription row.
    async updateAutoRenew(id: number, autoRenew: boolean): Promise<BusinessSubscription> {
        return prisma.businessSubscription.update({ where: { id }, data: { autoRenew } });
    },
};