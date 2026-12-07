// General Imports
import type { LoaderFunctionArgs } from "react-router";

// BuyBuyIn Shared Imports
import type { PaymentMethodType, TransactionStatusType } from "@buybuyin/shared/prisma/enums";

// API Services
import { apiJson, buildQueryString, ensureOk, extractQueryToObject, handleErrRedirect } from "./actionService";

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

// ----------------------------- LOADERS ---------------------------------------------------

const fetchTransactions = async (
    { request }: LoaderFunctionArgs,
    redirectPath: string,
    limit = "100"
): Promise<TransactionListResponse> => {
    try {
        const { query } = extractQueryToObject(request);

        const queryString = buildQueryString({ ...query, limit });

        // Main Fetch Request
        const res = await apiJson(`/transaction${queryString ? `?${queryString}` : ""}`, { method: "GET" });

        await ensureOk(res, "Failed to retrieve transactions");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, redirectPath);
    }
};

// ----------------------------- BRANCH MANAGER EXPORTS ------------------------------------

// GET: Fetches the branch manager's branch transactions
export const getBranchManagerTransactions = (args: LoaderFunctionArgs): Promise<TransactionListResponse> =>
    fetchTransactions(args, ROUTES.BRANCH_MANAGER.transactions);
