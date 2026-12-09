// BuyBuyin Shared Imports
import type { Prisma } from "@buybuyin/shared/prisma/client";
import { AccountStatusType, RoleType, TransactionStatusType } from "@buybuyin/shared/prisma/enums";

// Prisma.config
import prisma from "../config/prisma.config";

export const DASHBOARD_TRANSACTION_SELECT = {
    id: true,
    totalPrice: true,
    dateofTransaction: true,
    paymentMethod: true,
    status: true,
    userId: true,
    branchId: true,
    user: { select: { id: true, firstName: true, lastName: true } },
    transactionItems: { select: { quantity: true } },
} as const;

export type DashboardTransactionRow = Prisma.TransactionGetPayload<{
    select: typeof DASHBOARD_TRANSACTION_SELECT;
}>;

export const DASHBOARD_SALES_SELECT = {
    totalPrice: true,
    dateofTransaction: true,
    branchId: true,
} as const;

export type DashboardSalesRow = Prisma.TransactionGetPayload<{
    select: typeof DASHBOARD_SALES_SELECT;
}>;

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export default {
    async getTransactions(where: Prisma.TransactionWhereInput) {
        return prisma.transaction.findMany({
            where,
            select: DASHBOARD_TRANSACTION_SELECT,
            orderBy: { dateofTransaction: "desc" },
        });
    },

    async getSalesTransactions(where: Prisma.TransactionWhereInput) {
        return prisma.transaction.findMany({
            where,
            select: DASHBOARD_SALES_SELECT,
            orderBy: { dateofTransaction: "asc" },
        });
    },

    async aggregateTransactions(where: Prisma.TransactionWhereInput) {
        return prisma.transaction.aggregate({
            where,
            _sum: { totalPrice: true },
            _count: { _all: true },
        });
    },

    async getDistinctCustomerCount(where: Prisma.TransactionWhereInput) {
        // "Total customers" is proxied as distinct users attached to COMPLETE transactions in range.
        const rows = await prisma.transaction.findMany({
            where,
            distinct: ["userId"],
            select: { userId: true },
        });

        return rows.filter((row) => row.userId !== null).length;
    },

    async getRecentTransactions(where: Prisma.TransactionWhereInput, take: number) {
        return prisma.transaction.findMany({
            where,
            take,
            orderBy: { dateofTransaction: "desc" },
            select: DASHBOARD_TRANSACTION_SELECT,
        });
    },

    async getActiveEmployees(branchId: number) {
        return prisma.user.findMany({
            where: {
                branchId,
                accountStatus: AccountStatusType.ACTIVE,
                role: RoleType.CASHIER,
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                role: true,
            },
            orderBy: { firstName: "asc" },
        });
    },

    async getEmployeeSalesTotals(branchId: number, startDate: Date, endDate: Date) {
        return prisma.transaction.groupBy({
            by: ["userId"],
            where: {
                branchId,
                status: TransactionStatusType.COMPLETE,
                dateofTransaction: { gte: startDate, lte: endDate },
                userId: { not: null },
            },
            _sum: { totalPrice: true },
        });
    },

    async getBranchesForBusiness(businessId: number) {
        return prisma.branch.findMany({
            where: { businessId },
            select: {
                id: true,
                location: true,
            },
            orderBy: { id: "asc" },
        });
    },

    async getBranchEmployeeCounts(businessId: number) {
        return prisma.user.groupBy({
            by: ["branchId"],
            where: {
                businessId,
                branchId: { not: null },
                accountStatus: AccountStatusType.ACTIVE,
                role: { in: [RoleType.BRANCHMANAGER, RoleType.CASHIER] },
            },
            _count: { _all: true },
        });
    },
};
