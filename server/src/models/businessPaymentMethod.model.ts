import type { BusinessPaymentMethod } from "@buybuyin/shared/prisma/client";

import prisma from "../config/prisma.config";

export type BusinessPaymentMethodUpsertData = {
    cardHolderName: string;
    cardLast4: string;
    expirationDate: string;
    billingEmail: string;
    isDefault: boolean;
    businessId: number;
};

export default {
    async getByBusinessId(businessId: number): Promise<BusinessPaymentMethod | null> {
        return prisma.businessPaymentMethod.findUnique({
            where: { businessId },
        });
    },

    async upsertByBusinessId(
        businessId: number,
        data: Omit<BusinessPaymentMethodUpsertData, "businessId">
    ): Promise<BusinessPaymentMethod> {
        return prisma.businessPaymentMethod.upsert({
            where: { businessId },
            create: {
                ...data,
                businessId,
            },
            update: data,
        });
    },
};
