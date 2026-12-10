import { Prisma, type Subscription } from "@buybuyin/shared/prisma/client";

import prisma from "../config/prisma.config";

export type PlanCreateData = Omit<Prisma.SubscriptionCreateInput, "businessSubscriptions">;
export type PlanUpdateData = Omit<Prisma.SubscriptionUpdateInput, "businessSubscriptions">;

export default {
    // Lists every subscription plan, cheapest first.
    async getAll(): Promise<Subscription[]> {
        return prisma.subscription.findMany({
            orderBy: { baseCost: "asc" },
        });
    },

    async getById(id: number): Promise<Subscription | null> {
        return prisma.subscription.findUnique({ where: { id } });
    },

    async getByPackageType(packageType: string): Promise<Subscription | null> {
        return prisma.subscription.findUnique({ where: { packageType } });
    },

    async create(data: PlanCreateData): Promise<Subscription> {
        return prisma.subscription.create({ data });
    },

    async update(id: number, data: PlanUpdateData): Promise<Subscription> {
        return prisma.subscription.update({ where: { id }, data });
    },

    async delete(id: number): Promise<Subscription> {
        return prisma.subscription.delete({ where: { id } });
    },
};