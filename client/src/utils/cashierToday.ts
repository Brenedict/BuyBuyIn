// Shared helpers for cashier "today" (Asia/Manila) transaction filtering,
// formatting, and payment-method labels used by Dashboard / X-Read.

import type { PaymentMethodType } from "@buybuyin/shared/prisma/enums";
import type { TransactionEntry } from "../api/transactionService";
import { formatTransactionId } from "./formatId";

export const MANILA_TIME_ZONE = "Asia/Manila";

type CashierTransactionLike = {
    dateofTransaction: string;
    user: { id: number } | null;
};

// "YYYY-MM-DD" calendar day of `value` in Asia/Manila.
export function manilaDateString(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: MANILA_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}`;
}

// Today's "YYYY-MM-DD" in Asia/Manila (for <input type="date"> values).
export function manilaTodayString(now: Date = new Date()): string {
    return manilaDateString(now);
}

// e.g. "December 07, 2026" (Asia/Manila).
export function formatManilaDate(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("en-US", {
        timeZone: MANILA_TIME_ZONE,
        month: "long",
        day: "2-digit",
        year: "numeric",
    }).format(date);
}

// e.g. "10:00 am" (Asia/Manila).
export function formatManilaTime(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("en-US", {
        timeZone: MANILA_TIME_ZONE,
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    })
        .format(date)
        .toLowerCase();
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
    CASH: "Cash",
    CARD: "Card",
    ECASH: "E-Cash",
};

export function paymentMethodLabel(method: string): string {
    return PAYMENT_METHOD_LABELS[method as PaymentMethodType] ?? method;
}

// UI select values ("all" | "Cash" | "Card" | "E-Cash") -> API enum (undefined = no filter).
export function paymentMethodFromUiValue(value: string): PaymentMethodType | undefined {
    switch (value) {
        case "Cash":
            return "CASH";
        case "Card":
            return "CARD";
        case "E-Cash":
            return "ECASH";
        default:
            return undefined;
    }
}

// True when the transaction belongs to `userId` and happened on Manila day `day` ("YYYY-MM-DD").
export function isCashierTransactionOnDay(
    transaction: CashierTransactionLike,
    userId: number | null | undefined,
    day: string
): boolean {
    if (userId === null || userId === undefined) return false;
    if (transaction.user?.id !== userId) return false;
    return manilaDateString(transaction.dateofTransaction) === day;
}

export type CashierTransactionFilter = {
    userId?: number | null;
    from?: string;
    to?: string;
    // UI select value: "all" | "Cash" | "Card" | "E-Cash"
    paymentMethod?: string;
    search?: string;
};

// Completed transactions of the logged-in cashier within [from, to] (Manila days),
// optionally filtered by payment method and free-text search (receipt id,
// formatted date/time, or payment method label/enum).
export function filterCashierTransactions(
    transactions: TransactionEntry[],
    { userId, from = "", to = "", paymentMethod = "all", search = "" }: CashierTransactionFilter
): TransactionEntry[] {
    const apiPaymentMethod = paymentMethodFromUiValue(paymentMethod);
    const query = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
        if (transaction.status !== "COMPLETE") return false;
        if (userId === null || userId === undefined || transaction.user?.id !== userId) return false;

        const day = manilaDateString(transaction.dateofTransaction);
        if (from && day < from) return false;
        if (to && day > to) return false;
        if (apiPaymentMethod && transaction.paymentMethod !== apiPaymentMethod) return false;

        if (query) {
            const haystacks = [
                String(transaction.id),
                formatTransactionId(transaction.id),
                formatManilaDate(transaction.dateofTransaction),
                formatManilaTime(transaction.dateofTransaction),
                paymentMethodLabel(transaction.paymentMethod),
                transaction.paymentMethod,
            ];
            if (!haystacks.some((value) => value.toLowerCase().includes(query))) return false;
        }

        return true;
    });
}
