import type { User } from "@buybuyin/shared/prisma/browser";
import type { TransactionSummaryQueryType } from "@buybuyin/shared/schema/transaction";
import prisma from "../config/prisma.config";
import { HttpError } from "../utils/error.util";

type Requestor = Pick<User, "branchId">;
type SummaryBy = TransactionSummaryQueryType["summaryBy"];

export type SummaryTransaction = {
    totalPrice: number;
    discount: number;
    dateofTransaction: Date;
    paymentMethod: "CASH" | "ECASH" | "CARD";
    user: { firstName: string; lastName: string } | null;
};

type SummaryTotals = { transactions: number; totalSales: number; discounts: number; netSales: number };
type SummaryGroup = SummaryTotals & { label: string };

const TIME_ZONE = "Asia/Manila";
const paymentLabels = { CASH: "Cash", ECASH: "E-Cash", CARD: "Card" } as const;

const toCents = (amount: number) => Math.round(amount * 100);
const fromCents = (amount: number) => amount / 100;

function dateParts(date: Date, options: Intl.DateTimeFormatOptions): Record<string, string> {
    return Object.fromEntries(
        new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, ...options })
            .formatToParts(date)
            .filter((part) => part.type !== "literal")
            .map(({ type, value }) => [type, value])
    );
}

function manilaDate(date: Date): string {
    const parts = dateParts(date, { year: "numeric", month: "2-digit", day: "2-digit" });
    return `${parts.year}-${parts.month}-${parts.day}`;
}

function shiftLabel(date: Date): string {
    const hour = Number(dateParts(date, { hour: "2-digit", hourCycle: "h23" }).hour);
    if (hour >= 6 && hour < 12) return "Morning Shift (06:00-11:59)";
    if (hour >= 12 && hour < 18) return "Afternoon Shift (12:00-17:59)";
    return "Evening Shift (18:00-05:59)";
}

function cashierLabel(user: SummaryTransaction["user"]): string {
    return user ? `${user.firstName} ${user.lastName}`.trim() : "Unknown cashier";
}

function emptyTotals(): SummaryTotals {
    return { transactions: 0, totalSales: 0, discounts: 0, netSales: 0 };
}

function makeAccumulator() {
    return { transactions: 0, totalSalesCents: 0, discountsCents: 0, netSalesCents: 0 };
}

function addTransaction(accumulator: ReturnType<typeof makeAccumulator>, transaction: SummaryTransaction) {
    const netSalesCents = toCents(transaction.totalPrice);
    const discountsCents = toCents(transaction.discount);
    accumulator.transactions += 1;
    accumulator.totalSalesCents += netSalesCents + discountsCents;
    accumulator.discountsCents += discountsCents;
    accumulator.netSalesCents += netSalesCents;
}

function toTotals(accumulator: ReturnType<typeof makeAccumulator>): SummaryTotals {
    return {
        transactions: accumulator.transactions,
        totalSales: fromCents(accumulator.totalSalesCents),
        discounts: fromCents(accumulator.discountsCents),
        netSales: fromCents(accumulator.netSalesCents),
    };
}

export function buildTransactionSummary(transactions: SummaryTransaction[], summaryBy: SummaryBy) {
    const overall = makeAccumulator();
    const grouped = new Map<string, ReturnType<typeof makeAccumulator>>();
    const paymentTotals = new Map<SummaryTransaction["paymentMethod"], number>([
        ["CASH", 0],
        ["CARD", 0],
        ["ECASH", 0],
    ]);
    const dailyTotals = new Map<string, ReturnType<typeof makeAccumulator>>();

    for (const transaction of transactions) {
        addTransaction(overall, transaction);
        paymentTotals.set(
            transaction.paymentMethod,
            (paymentTotals.get(transaction.paymentMethod) ?? 0) + toCents(transaction.totalPrice)
        );

        const day = manilaDate(transaction.dateofTransaction);
        const groupLabel =
            summaryBy === "day"
                ? day
                : summaryBy === "cashier"
                  ? cashierLabel(transaction.user)
                  : shiftLabel(transaction.dateofTransaction);
        const group = grouped.get(groupLabel) ?? makeAccumulator();
        addTransaction(group, transaction);
        grouped.set(groupLabel, group);

        const daily = dailyTotals.get(day) ?? makeAccumulator();
        addTransaction(daily, transaction);
        dailyTotals.set(day, daily);
    }

    const sortGroups = (entries: [string, ReturnType<typeof makeAccumulator>][]) =>
        entries
            .sort(([left], [right]) => left.localeCompare(right))
            .map(([label, accumulator]): SummaryGroup => ({ label, ...toTotals(accumulator) }));

    const groups = sortGroups([...grouped.entries()]);
    const dailyRows = [...dailyTotals.entries()]
        .sort(([left], [right]) => right.localeCompare(left))
        .map(([label, accumulator]): SummaryGroup => ({ label, ...toTotals(accumulator) }));

    return {
        totals: toTotals(overall),
        groups,
        dailyRows,
        payments: [...paymentTotals.entries()].map(([method, cents]) => ({
            method: paymentLabels[method],
            amount: fromCents(cents),
        })),
    };
}

const nextDate = (date: string): string => {
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7));
    const day = Number(date.slice(8, 10));
    return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
};

export function makeTransactionDateFilter(from?: string, to?: string) {
    if (from && to && from > to) throw new HttpError(400, "Start date must be on or before end date");

    return {
        ...(from || to
            ? {
                  dateofTransaction: {
                      ...(from ? { gte: new Date(`${from}T00:00:00.000+08:00`) } : {}),
                      ...(to ? { lt: new Date(`${nextDate(to)}T00:00:00.000+08:00`) } : {}),
                  },
              }
            : {}),
    };
}

export default {
    async getSummary(requestor: Requestor, query: TransactionSummaryQueryType) {
        if (requestor.branchId === null || requestor.branchId === undefined) {
            throw new HttpError(403, "User is not attached to a branch");
        }

        const transactions = await prisma.transaction.findMany({
            where: {
                branchId: requestor.branchId,
                status: "COMPLETE",
                ...makeTransactionDateFilter(query.from, query.to),
            },
            select: {
                totalPrice: true,
                discount: true,
                dateofTransaction: true,
                paymentMethod: true,
                user: { select: { firstName: true, lastName: true } },
            },
            orderBy: { dateofTransaction: "asc" },
        });

        return buildTransactionSummary(transactions, query.summaryBy);
    },
};