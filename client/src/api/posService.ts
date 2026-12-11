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

// Session-only cache for online POS inventory searches. The whole cache is
// cleared on any successful sale creation in this client and whenever an
// online search falls back to the local snapshot, so it can never hide just
// changed inventory or prices after a sale made here. Offline results from
// `searchLocalInventory` are never cached.
const POS_INVENTORY_SEARCH_CACHE_LIMIT = 50;

const posInventorySearchCache = new Map<string, BranchInventoryProduct[]>();
const posInventorySearchInFlight = new Map<string, Promise<BranchInventoryProduct[]>>();
let posInventorySearchCacheGeneration = 0;

const clearPosInventorySearchCache = () => {
    posInventorySearchCacheGeneration += 1;
    posInventorySearchCache.clear();
    posInventorySearchInFlight.clear();
};

const cachePosInventorySearch = (key: string, results: BranchInventoryProduct[], generation: number) => {
    // A request that started before the cache was cleared (e.g. by a sale
    // completing while it was in flight) must not repopulate it afterwards.
    if (generation !== posInventorySearchCacheGeneration) return;

    posInventorySearchCache.delete(key);
    posInventorySearchCache.set(key, results);
    while (posInventorySearchCache.size > POS_INVENTORY_SEARCH_CACHE_LIMIT) {
        const oldestKey = posInventorySearchCache.keys().next().value;
        if (oldestKey === undefined) break;
        posInventorySearchCache.delete(oldestKey);
    }
};

export const searchPosInventory = async (search: string): Promise<BranchInventoryProduct[]> => {
    const isOffline = OfflineStore.getState().isOffline || (typeof navigator !== "undefined" && !navigator.onLine);

    if (isOffline) {
        return searchLocalInventory(search);
    }

    const cacheKey = search.trim().toLowerCase();
    const cached = posInventorySearchCache.get(cacheKey);
    if (cached) {
        // Refresh recency so the bounded cache evicts the least recently used entry.
        posInventorySearchCache.delete(cacheKey);
        posInventorySearchCache.set(cacheKey, cached);
        return [...cached];
    }

    const inFlight = posInventorySearchInFlight.get(cacheKey);
    if (inFlight) {
        return inFlight.then((results) => [...results]);
    }

    const generation = posInventorySearchCacheGeneration;
    const request = (async (): Promise<BranchInventoryProduct[]> => {
        try {
            const query = new URLSearchParams({ search, page: "1", limit: "100" });
            const response = await apiJson(`/branch-inventory?${query}`, { method: "GET" });

            if (!response.ok) {
                throw await readError(response, "Unable to search this branch's inventory.");
            }

            const inventory: BranchInventoryListResponse = await response.json();
            const results = inventory.items.filter((item) => item.quantity > 0).map((item) => item.product);
            cachePosInventorySearch(cacheKey, results, generation);
            return [...results];
        } catch (error) {
            // If the request failed due to connectivity, fall back to local snapshot.
            // Fallback results are never cached, and any cached online results are
            // dropped so stale data is not served on the next online search.
            if (OfflineStore.getState().isOffline || error instanceof TypeError) {
                clearPosInventorySearchCache();
                try {
                    return await searchLocalInventory(search);
                } catch {
                    // fall through to original error
                }
            }
            throw error;
        }
    })();

    posInventorySearchInFlight.set(cacheKey, request);
    const forgetInFlight = () => {
        if (posInventorySearchInFlight.get(cacheKey) === request) {
            posInventorySearchInFlight.delete(cacheKey);
        }
    };
    void request.then(forgetInFlight, forgetInFlight);

    return request.then((results) => [...results]);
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

    // A completed sale may have changed inventory/prices: drop cached searches.
    clearPosInventorySearchCache();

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

    // Starting a gateway payment creates a transaction that may change
    // inventory/prices: drop cached searches (as for a completed sale).
    clearPosInventorySearchCache();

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
