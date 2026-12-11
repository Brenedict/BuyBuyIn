import { describe, expect, it } from "@jest/globals";
import {
    buildTransactionSummary,
    makeTransactionDateFilter,
    type SummaryTransaction,
} from "../../src/service/transactionSummary.service";

const transactions: SummaryTransaction[] = [
    {
        totalPrice: 90,
        discount: 10,
        dateofTransaction: new Date("2026-12-09T22:30:00.000Z"),
        paymentMethod: "CASH",
        user: { firstName: "Kai", lastName: "Cashier" },
    },
    {
        totalPrice: 180,
        discount: 20,
        dateofTransaction: new Date("2026-12-10T02:00:00.000Z"),
        paymentMethod: "CARD",
        user: { firstName: "Kai", lastName: "Cashier" },
    },
    {
        totalPrice: 50,
        discount: 0,
        dateofTransaction: new Date("2026-12-10T05:30:00.000Z"),
        paymentMethod: "ECASH",
        user: null,
    },
];

describe("transaction summary aggregation", () => {
    it("calculates gross sales, discounts, net sales and payment method totals", () => {
        const summary = buildTransactionSummary(transactions, "day");

        expect(summary.totals).toEqual({ transactions: 3, totalSales: 350, discounts: 30, netSales: 320 });
        expect(summary.payments).toEqual([
            { method: "Cash", amount: 90 },
            { method: "Card", amount: 180 },
            { method: "E-Cash", amount: 50 },
        ]);
    });

    it("groups days and time blocks in Manila local time", () => {
        const daily = buildTransactionSummary(transactions, "day");
        const shifts = buildTransactionSummary(transactions, "closing-shift");

        expect(daily.groups.map(({ label, transactions: count }) => [label, count])).toEqual([
            ["2026-12-10", 3],
        ]);
        expect(shifts.groups.map(({ label, transactions: count }) => [label, count])).toEqual([
            ["Afternoon Shift (12:00-17:59)", 1],
            ["Morning Shift (06:00-11:59)", 2],
        ]);
    });

    it("groups by cashier name and identifies missing cashier records", () => {
        const summary = buildTransactionSummary(transactions, "cashier");

        expect(summary.groups.map(({ label, transactions: count }) => [label, count])).toEqual([
            ["Kai Cashier", 2],
            ["Unknown cashier", 1],
        ]);
    });

    it("uses inclusive Manila calendar dates by converting the end date to an exclusive bound", () => {
        const filter = makeTransactionDateFilter("2026-12-10", "2026-12-10");

        expect(filter.dateofTransaction?.gte?.toISOString()).toBe("2026-12-09T16:00:00.000Z");
        expect(filter.dateofTransaction?.lt?.toISOString()).toBe("2026-12-10T16:00:00.000Z");
    });
});