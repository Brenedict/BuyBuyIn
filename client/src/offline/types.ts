import type { BranchInventoryProduct } from "@buybuyin/shared/schema/branchInventory";
import type { TransactionItemType } from "@buybuyin/shared/schema/transactionItem";

export type PosSnapshotData = {
    schemaVersion: number;
    generatedAt: string;
    branch: {
        id: number;
        location: string;
        businessId: number | null;
        businessName: string | null;
    };
    products: Array<{
        id: number;
        productName: string;
        basePrice: number;
        shelfPrice: number;
        businessId: number | null;
        supplierId: number | null;
    }>;
    branchInventoryItems: Array<{
        id: number;
        quantity: number;
        reorderThreshold: number;
        branchId: number | null;
        productId: number | null;
    }>;
    categories: Array<{
        id: number;
        categoryName: string;
        businessId: number;
    }>;
    productCategories: Array<{
        categoryId: number;
        productId: number;
    }>;
    branchWideOffers: Array<{
        id: number;
        offerName: string;
        description: string;
        startDate: string;
        endDate: string;
        isExclusive: boolean;
        offerStatus: string;
        offerType: string;
        discountType: string | null;
        overallDiscountValue: number | null;
        businessId: number | null;
        branchOfferStatus: string;
    }>;
    branchWideOfferProducts: Array<{
        branchWideOfferId: number;
        productId: number;
        unitDiscountValue: number;
        requiredQuantity: number;
        discountType: string;
    }>;
};

export type LocalPosInventoryItem = {
    inventoryId: number;
    quantity: number;
    reorderThreshold: number;
    branchId: number | null;
    product: BranchInventoryProduct;
};

export type OfflineTransactionPayload = {
    idempotencyKey: string;
    branchId?: number;
    userId?: number;
    totalPrice: number;
    dateofTransaction: string;
    paymentMethod: "CASH";
    status: "COMPLETE";
    discount: number;
    items: TransactionItemType[];
};

export type OutboxStatus = "pending" | "synced" | "conflict" | "error";

export type OutboxRecord = {
    id: string;
    payload_json: string;
    created_at: string;
    status: OutboxStatus;
    error_message: string | null;
    server_transaction_id: number | null;
};
