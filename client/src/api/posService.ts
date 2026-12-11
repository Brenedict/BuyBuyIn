import type { BranchInventoryListResponse, BranchInventoryProduct } from "@buybuyin/shared/schema/branchInventory";
import type { BranchWideOfferEntry, BranchWideOfferListResponse } from "@buybuyin/shared/schema/branchWideOffer";
import type { TransactionFormCreateType } from "@buybuyin/shared/schema/transaction";
import { apiJson } from "./actionService";
import OfflineStore from "./offlineStore";

export type PosTransactionResponse = {
    transaction: {
        id: number;
        totalPrice: number;
    };
    message: string;
};

export type PosGatewayPaymentResponse = {
    transactionId: number;
    checkoutUrl: string;
    totalPrice: number;
};

export type PosGatewayPaymentStatus = {
    id: number;
    status: "PENDING" | "VOID" | "COMPLETE" | "REFUNDED";
    totalPrice: number;
};

export type PosTransactionListItem = {
    id: number;
    totalPrice: number;
    dateofTransaction: string;
    paymentMethod: "CASH" | "ECASH" | "CARD";
    status: "VOID" | "COMPLETE" | "REFUNDED";
    discount: number;
    user: { firstName: string; lastName: string };
    transactionItems: Array<{
        id: number;
        quantity: number;
        currentPrice: number;
        productId: number | null;
        branchWideOfferId: number | null;
    }>;
};

const readError = async (response: Response, fallback: string): Promise<Error> => {
    try {
        const body = await response.json();
        return new Error(typeof body.error === "string" ? body.error : fallback);
    } catch {
        return new Error(fallback);
    }
};

const searchLocalInventory = async (search: string): Promise<BranchInventoryProduct[]> => {
    const { searchLocalPosProducts } = await import("../offline/posRepository");
    return searchLocalPosProducts(search);
};

export const searchPosInventory = async (search: string): Promise<BranchInventoryProduct[]> => {
    const isOffline = OfflineStore.getState().isOffline || (typeof navigator !== "undefined" && !navigator.onLine);

    if (isOffline) {
        return searchLocalInventory(search);
    }

    try {
        const query = new URLSearchParams({ search, page: "1", limit: "100" });
        const response = await apiJson(`/branch-inventory?${query}`, { method: "GET" });

        if (!response.ok) {
            throw await readError(response, "Unable to search this branch's inventory.");
        }

        const inventory: BranchInventoryListResponse = await response.json();
        return inventory.items.filter((item) => item.quantity > 0).map((item) => item.product);
    } catch (error) {
        // If the request failed due to connectivity, fall back to local snapshot.
        if (OfflineStore.getState().isOffline || error instanceof TypeError) {
            try {
                return await searchLocalInventory(search);
            } catch {
                // fall through to original error
            }
        }
        throw error;
    }
};

export const fetchPosBranchWideOffers = async (): Promise<BranchWideOfferEntry[]> => {
    const isOffline = OfflineStore.getState().isOffline || (typeof navigator !== "undefined" && !navigator.onLine);

    if (isOffline) {
        const { getLocalBranchWideOffers } = await import("../offline/posRepository");
        return getLocalBranchWideOffers();
    }

    try {
        const response = await apiJson("/branch-wide-offers?page=1&limit=100", { method: "GET" });
        if (!response.ok) {
            throw await readError(response, "Unable to load branch offers.");
        }
        const result: BranchWideOfferListResponse = await response.json();
        return result.items;
    } catch (error) {
        if (OfflineStore.getState().isOffline || error instanceof TypeError) {
            try {
                const { getLocalBranchWideOffers } = await import("../offline/posRepository");
                return await getLocalBranchWideOffers();
            } catch {
                // fall through to original error
            }
        }
        throw error;
    }
};

export const createPosTransaction = async (transaction: TransactionFormCreateType): Promise<PosTransactionResponse> => {
    const response = await apiJson("/transaction", {
        method: "POST",
        body: JSON.stringify(transaction),
    });

    if (!response.ok) {
        throw await readError(response, "Unable to complete this transaction.");
    }

    return response.json();
};

export const createPosGatewayPayment = async (
    transaction: TransactionFormCreateType
): Promise<PosGatewayPaymentResponse> => {
    const response = await apiJson("/transaction/payments", {
        method: "POST",
        body: JSON.stringify(transaction),
    });

    if (!response.ok) {
        throw await readError(response, "Unable to start Xendit checkout.");
    }

    return response.json();
};

export const getPosGatewayPaymentStatus = async (transactionId: number): Promise<PosGatewayPaymentStatus> => {
    const response = await apiJson(`/transaction/payments/${transactionId}`, { method: "GET" });

    if (!response.ok) {
        throw await readError(response, "Unable to check payment status.");
    }

    return response.json();
};

export const getPosTransactions = async (): Promise<PosTransactionListItem[]> => {
    const response = await apiJson("/transaction?page=1&limit=100", { method: "GET" });
    if (!response.ok) {
        throw await readError(response, "Unable to load transaction history.");
    }

    const result: { transactions: PosTransactionListItem[] } = await response.json();
    return result.transactions;
};
