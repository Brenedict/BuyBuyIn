// General Imports
import { redirect, type LoaderFunctionArgs } from "react-router";

// BuyBuyIn Shared Imports
import type { PaymentMethodType, TransactionStatusType } from "@buybuyin/shared/prisma/enums";
import type { TransactionSummaryQueryType } from "@buybuyin/shared/schema/transaction";

// API Services
import { apiJson, buildQueryString, ensureOk, handleErrRedirect } from "./actionService";

// Routes & Utils
import { ROUTES } from "../routes/Routes";

// ----------------------------- TYPES -----------------------------------------------------

export type TransactionItemEntry = {
    id: number;
    quantity: number;
    currentPrice: number;
    isBundle: boolean;
    productId: number | null;
    branchWideOfferId: number | null;
};

export type TransactionEntry = {
    id: number;
    totalPrice: number;
    dateofTransaction: string;
    paymentMethod: PaymentMethodType;
    status: TransactionStatusType;
    discount: number;
    branch: { id: number; location: string };
    user: { id: number; firstName: string; lastName: string } | null;
    transactionItems: TransactionItemEntry[];
};

export type TransactionListResponse = {
    transactions: TransactionEntry[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type TransactionSummaryResponse = {
    totals: { transactions: number; totalSales: number; discounts: number; netSales: number };
    groups: Array<{ label: string; transactions: number; totalSales: number; discounts: number; netSales: number }>;
    dailyRows: Array<{ label: string; transactions: number; totalSales: number; discounts: number; netSales: number }>;
    payments: Array<{ method: string; amount: number }>;
};

export const getCashierTransactionSummary = async (
    query: TransactionSummaryQueryType
): Promise<TransactionSummaryResponse> => {
    const queryString = buildQueryString(query);
    const response = await apiJson(`/transaction/summary${queryString ? `?${queryString}` : ""}`, { method: "GET" });
    await ensureOk(response, "Failed to retrieve transaction summary");
    return response.json();
};

// ----------------------------- LOADERS ---------------------------------------------------

const parseTransactionId = (id?: string) => {
    const transactionId = Number(id);

    return Number.isInteger(transactionId) && transactionId > 0 ? transactionId : null;
};

const fetchTransactions = async (
    { request }: LoaderFunctionArgs,
    redirectPath: string,
    limit = "1000"
): Promise<TransactionListResponse> => {
    try {
        // Fetch the full branch-scoped list once; the page filters/paginates client-side
        // (search/cashier/payment/quantity/timeframe/`page`), so forward no client query params.
        const queryString = buildQueryString({ limit });

        // Main Fetch Request
        const res = await apiJson(`/transaction${queryString ? `?${queryString}` : ""}`, { method: "GET" });

        await ensureOk(res, "Failed to retrieve transactions");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, redirectPath);
    }
};

const fetchTransaction = async (
    { params, request }: LoaderFunctionArgs,
    redirectPath: string
): Promise<TransactionEntry | null> => {
    try {
        const transactionId = parseTransactionId(params.id);

        if (transactionId === null) {
            throw redirect(redirectPath);
        }

        // Main Fetch Request
        const res = await apiJson(`/transaction/${transactionId}`, { method: "GET" });

        if (res.status === 404) {
            return null;
        }

        await ensureOk(res, "Failed to retrieve transaction");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, redirectPath);
    }
};

// ----------------------------- CASHIER EXPORTS ------------------------------------

// GET: Fetches the branch-scoped transaction list (cashier pages filter client-side)
export const getCashierTransactions = async (): Promise<TransactionListResponse> => {
    const queryString = buildQueryString({ limit: "1000" });

    const response = await apiJson(`/transaction${queryString ? `?${queryString}` : ""}`, { method: "GET" });

    await ensureOk(response, "Failed to retrieve transactions");

    return response.json();
};

// GET: Fetches a single branch-scoped transaction (null when not found)
export const getCashierTransaction = async (id: number | string): Promise<TransactionEntry | null> => {
    const transactionId = parseTransactionId(String(id));

    if (transactionId === null) {
        return null;
    }

    const response = await apiJson(`/transaction/${transactionId}`, { method: "GET" });

    if (response.status === 404) {
        return null;
    }

    await ensureOk(response, "Failed to retrieve transaction");

    return response.json();
};

// ----------------------------- BRANCH MANAGER EXPORTS ------------------------------------

// GET: Fetches the branch manager's branch transactions
export const getBranchManagerTransactions = (args: LoaderFunctionArgs): Promise<TransactionListResponse> =>
    fetchTransactions(args, ROUTES.BRANCH_MANAGER.transactions);

// GET: Fetches a single branch manager transaction
export const getBranchManagerTransaction = (args: LoaderFunctionArgs): Promise<TransactionEntry | null> =>
    fetchTransaction(args, ROUTES.BRANCH_MANAGER.transactions);
