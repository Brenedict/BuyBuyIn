import type { User } from "@buybuyin/shared/prisma/browser";
import type { TransactionItemType, TransactionItemUpdateType } from "@buybuyin/shared/schema/transactionItem";
import TransactionItemModel, { TRANSACTION_ITEM_SELECT } from "../models/transactionItem.model";
import TransactionModel from "../models/transaction.model";
import prisma from "../config/prisma.config";
import TransactionPricingService, { type PricingItem } from "./transactionPricing.service";
import { HttpError } from "../utils/error.util";

type Requestor = Pick<User, "id" | "role" | "businessId" | "branchId">;

const getTransaction = async (requestor: Requestor, transactionId: number) => {
    if (requestor.branchId === null || requestor.branchId === undefined) {
        throw new HttpError(403, "User is not attached to a branch");
    }

    const [transaction] = await TransactionModel.getTransactions({
        where: { id: transactionId, branchId: requestor.branchId },
        take: 1,
    });

    if (!transaction) {
        throw new HttpError(404, "Transaction not found");
    }

    return transaction;
};

const normalizeItem = (item: TransactionItemType): PricingItem => {
    const hasProduct = item.productId !== undefined;
    const hasOffer = item.branchWideOfferId !== undefined;

    if (hasProduct === hasOffer) {
        throw new HttpError(400, "Each item must reference either a product or a branch-wide offer, not both.");
    }

    return {
        productId: item.productId ?? null,
        branchWideOfferId: item.branchWideOfferId ?? null,
        quantity: item.quantity,
        isBundle: item.isBundle,
    };
};

const toPricingItem = (item: {
    productId: number | null;
    branchWideOfferId: number | null;
    quantity: number;
    isBundle: boolean;
}): PricingItem => ({
    productId: item.productId,
    branchWideOfferId: item.branchWideOfferId,
    quantity: item.quantity,
    isBundle: item.isBundle,
});

export default {
    async getTransactionItems(requestor: Requestor, transactionId: number) {
        await getTransaction(requestor, transactionId);
        return TransactionItemModel.getTransactionItems(transactionId);
    },

    async getTransactionItem(requestor: Requestor, transactionId: number, itemId: number) {
        await getTransaction(requestor, transactionId);
        const item = await TransactionItemModel.getTransactionItem(transactionId, itemId);

        if (!item) {
            throw new HttpError(404, "Transaction item not found");
        }

        return item;
    },

    async createTransactionItem(requestor: Requestor, transactionId: number, input: TransactionItemType) {
        await getTransaction(requestor, transactionId);
        const data = normalizeItem(input);

        return prisma.$transaction(async (tx) => {
            const existingItems = await tx.transactionItem.findMany({
                where: { transactionId },
                select: { productId: true, branchWideOfferId: true, quantity: true, isBundle: true },
            });
            const priced = await TransactionPricingService.priceItems(
                [...existingItems.map(toPricingItem), data],
                requestor,
                tx
            );
            const row = priced.rows.at(-1);

            if (!row) {
                throw new HttpError(500, "Failed to price transaction item");
            }

            const item = await tx.transactionItem.create({
                data: { ...row, transactionId },
                select: TRANSACTION_ITEM_SELECT,
            });

            await TransactionPricingService.recalculateTransaction(transactionId, requestor, tx);

            return item;
        });
    },

    async updateTransactionItem(
        requestor: Requestor,
        transactionId: number,
        itemId: number,
        input: TransactionItemUpdateType
    ) {
        await getTransaction(requestor, transactionId);
        const existing = await TransactionItemModel.getTransactionItem(transactionId, itemId);

        if (!existing) {
            throw new HttpError(404, "Transaction item not found");
        }

        const nextItem: TransactionItemType = {
            productId:
                input.productId ??
                (input.branchWideOfferId !== undefined ? undefined : (existing.productId ?? undefined)),
            branchWideOfferId:
                input.branchWideOfferId ??
                (input.productId !== undefined ? undefined : (existing.branchWideOfferId ?? undefined)),
            quantity: input.quantity ?? existing.quantity,
            isBundle: input.isBundle ?? existing.isBundle,
        };
        const data = normalizeItem(nextItem);

        return prisma.$transaction(async (tx) => {
            const allItems = await tx.transactionItem.findMany({
                where: { transactionId },
                select: { id: true, productId: true, branchWideOfferId: true, quantity: true, isBundle: true },
            });
            const targetIndex = allItems.findIndex((item) => item.id === itemId);

            if (targetIndex === -1) {
                throw new HttpError(404, "Transaction item not found");
            }

            const prospectiveItems = allItems.map((item, index) =>
                index === targetIndex ? data : toPricingItem(item)
            );
            const priced = await TransactionPricingService.priceItems(prospectiveItems, requestor, tx);
            const row = priced.rows[targetIndex];

            if (!row) {
                throw new HttpError(500, "Failed to price transaction item");
            }

            const item = await tx.transactionItem.update({
                where: { id: itemId },
                data: {
                    productId: row.productId,
                    branchWideOfferId: row.branchWideOfferId,
                    quantity: row.quantity,
                    isBundle: row.isBundle,
                    currentPrice: row.currentPrice,
                },
                select: TRANSACTION_ITEM_SELECT,
            });

            await TransactionPricingService.recalculateTransaction(transactionId, requestor, tx);

            return item;
        });
    },

    async deleteTransactionItem(requestor: Requestor, transactionId: number, itemId: number): Promise<void> {
        await getTransaction(requestor, transactionId);
        const existing = await TransactionItemModel.getTransactionItem(transactionId, itemId);

        if (!existing) {
            throw new HttpError(404, "Transaction item not found");
        }

        await prisma.$transaction(async (tx) => {
            await tx.transactionItem.delete({ where: { id: itemId } });
            await TransactionPricingService.recalculateTransaction(transactionId, requestor, tx);
        });
    },
};
