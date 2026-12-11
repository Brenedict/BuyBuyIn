// General Imports
import type { TransactionUpdateInput, TransactionWhereInput } from "@buybuyin/shared/prisma/models";
import type { User } from "@buybuyin/shared/prisma/browser";
import type { Prisma } from "@buybuyin/shared/prisma/client";
import type {
    TransactionFormCreateType,
    TransactionFormUpdateType,
    TransactionQueryType,
} from "@buybuyin/shared/schema/transaction";

// Models
import TransactionModel, { TRANSACTION_SELECT } from "../models/transaction.model";

// Prisma config
import prisma from "../config/prisma.config";

// Services
import TransactionPricingService, { type PricingItem } from "./transactionPricing.service";

// Utils
import { HttpError } from "../utils/error.util";

// ----------------------------- TYPES -----------------------------------------------------

type Requestor = Pick<User, "id" | "role" | "businessId" | "branchId">;
type TransactionRow = NonNullable<Awaited<ReturnType<typeof TransactionModel.getTransactionById>>>;

// ----------------------------- PRIVATE FUNCTIONS -----------------------------------------

const resolveBranchId = (requestor: Requestor): number => {
    if (requestor.branchId === null || requestor.branchId === undefined) {
        throw new HttpError(403, "User is not attached to a branch");
    }

    return requestor.branchId;
};

const normalizeTransactionItems = (items: TransactionFormCreateType["items"]): PricingItem[] => {
    return items.map((item) => {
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
    });
};

const getProductQuantities = (items: Array<{ productId: number | null; quantity: number }>) => {
    const quantities = new Map<number, number>();

    for (const item of items) {
        if (item.productId === null) continue;
        quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    return [...quantities.entries()].sort(([productIdA], [productIdB]) => productIdA - productIdB);
};

const decreaseInventory = async (
    tx: Prisma.TransactionClient,
    branchId: number,
    items: Array<{ productId: number | null; quantity: number }>
) => {
    for (const [productId, quantity] of getProductQuantities(items)) {
        const inventory = await tx.branchInventoryItem.findFirst({
            where: { branchId, productId },
            select: { id: true, product: { select: { productName: true } } },
        });

        if (!inventory) {
            throw new HttpError(409, "A product in this transaction is not stocked at this branch.");
        }

        const updated = await tx.branchInventoryItem.updateMany({
            where: { id: inventory.id, quantity: { gte: quantity } },
            data: { quantity: { decrement: quantity } },
        });

        if (updated.count !== 1) {
            throw new HttpError(409, `Not enough stock for ${inventory.product?.productName ?? "this product"}.`);
        }
    }
};

const increaseInventory = async (
    tx: Prisma.TransactionClient,
    branchId: number,
    items: Array<{ productId: number | null; quantity: number }>
) => {
    for (const [productId, quantity] of getProductQuantities(items)) {
        await tx.branchInventoryItem.updateMany({
            where: { branchId, productId },
            data: { quantity: { increment: quantity } },
        });
    }
};

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export default {
    resolveBranchId,

    async getTransactions(requestor: Requestor, query: TransactionQueryType) {
        const branchId = resolveBranchId(requestor);
        const { status, paymentMethod, page, limit } = query;

        const where: TransactionWhereInput = {
            branchId,
            ...(status && { status }),
            ...(paymentMethod && { paymentMethod }),
        };

        const [transactions, total] = await Promise.all([
            TransactionModel.getTransactions({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { dateofTransaction: "desc" },
            }),
            TransactionModel.count({ where }),
        ]);

        return {
            transactions,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        };
    },

    async getTransaction(requestor: Requestor, transactionId: number): Promise<TransactionRow> {
        const branchId = resolveBranchId(requestor);

        const [transaction] = await TransactionModel.getTransactions({
            where: { id: transactionId, branchId },
            take: 1,
        });

        if (!transaction) {
            throw new HttpError(404, "Transaction not found");
        }

        return transaction;
    },

    // Unit prices are derived server-side. Discount = overall-offer discount (server-derived) plus an
    // optional manual/senior discount from the client (capped server-side to the remaining subtotal).
    async createTransaction(requestor: Requestor, input: TransactionFormCreateType): Promise<TransactionRow> {
        if (input.paymentMethod !== "CASH") {
            throw new HttpError(400, "E-cash and card payments must use gateway checkout.");
        }

        const branchId = resolveBranchId(requestor);
        const normalizedItems = normalizeTransactionItems(input.items);
        const priced = await TransactionPricingService.priceItems(normalizedItems, requestor, prisma, new Date(), input.discount ?? 0);

        const transaction = await prisma.$transaction(async (tx) => {
            await decreaseInventory(tx, branchId, priced.rows);

            const created = await tx.transaction.create({
                data: {
                    totalPrice: priced.totalPrice,
                    dateofTransaction: new Date(),
                    paymentMethod: input.paymentMethod,
                    status: "COMPLETE",
                    discount: priced.discount,
                    branchId,
                    userId: requestor.id,
                },
                select: TRANSACTION_SELECT,
            });

            await tx.transactionItem.createMany({
                data: priced.rows.map((item) => ({
                    ...item,
                    transactionId: created.id,
                })),
            });

            return tx.transaction.findUnique({
                where: { id: created.id },
                select: TRANSACTION_SELECT,
            });
        });

        if (!transaction) {
            throw new HttpError(500, "Failed to create transaction");
        }

        return transaction;
    },

    async createPendingPaymentTransaction(requestor: Requestor, input: TransactionFormCreateType): Promise<TransactionRow> {
        if (input.paymentMethod === "CASH") {
            throw new HttpError(400, "Cash payments do not use gateway checkout.");
        }

        const branchId = resolveBranchId(requestor);
        const normalizedItems = normalizeTransactionItems(input.items);
        const priced = await TransactionPricingService.priceItems(normalizedItems, requestor, prisma, new Date(), input.discount ?? 0);

        const transaction = await prisma.$transaction(async (tx) => {
            await decreaseInventory(tx, branchId, priced.rows);

            const created = await tx.transaction.create({
                data: {
                    totalPrice: priced.totalPrice,
                    dateofTransaction: new Date(),
                    paymentMethod: input.paymentMethod,
                    status: "PENDING",
                    discount: priced.discount,
                    branchId,
                    userId: requestor.id,
                },
            });

            await tx.transactionItem.createMany({
                data: priced.rows.map((item) => ({
                    ...item,
                    transactionId: created.id,
                })),
            });

            return tx.transaction.findUnique({
                where: { id: created.id },
                select: TRANSACTION_SELECT,
            });
        });

        if (!transaction) {
            throw new HttpError(500, "Failed to create pending transaction");
        }

        return transaction;
    },

    async completePendingPaymentTransaction(transactionId: number): Promise<void> {
        await prisma.transaction.updateMany({
            where: { id: transactionId, status: "PENDING" },
            data: { status: "COMPLETE" },
        });
    },

    async voidPendingPaymentTransaction(transactionId: number): Promise<void> {
        await prisma.$transaction(async (tx) => {
            const updated = await tx.transaction.updateMany({
                where: { id: transactionId, status: "PENDING" },
                data: { status: "VOID" },
            });

            if (updated.count === 0) return;

            const items = await tx.transactionItem.findMany({
                where: { transactionId },
                select: { productId: true, quantity: true },
            });
            const transaction = await tx.transaction.findUnique({
                where: { id: transactionId },
                select: { branchId: true },
            });

            if (transaction?.branchId !== null && transaction?.branchId !== undefined) {
                await increaseInventory(tx, transaction.branchId, items);
            }
        });
    },

    async updateTransaction(
        requestor: Requestor,
        transactionId: number,
        input: TransactionFormUpdateType
    ): Promise<TransactionRow> {
        const branchId = resolveBranchId(requestor);

        const [existing] = await TransactionModel.getTransactions({
            where: { id: transactionId, branchId },
            take: 1,
        });

        if (!existing) {
            throw new HttpError(404, "Transaction not found");
        }

        // Deprecated: item currentPrice is accepted but ignored; unit prices are derived server-side.
        // input.discount is ignored on update; create/checkout flows accept it as manual/senior discount (capped).
        const { items, discount: _ignoredDiscount, ...fields } = input;
        const data: TransactionUpdateInput = { ...fields };

        const updated = await prisma.$transaction(async (tx) => {
            let nextTransaction = existing;

            if (Object.keys(fields).length > 0) {
                nextTransaction = await tx.transaction.update({
                    where: { id: transactionId },
                    data,
                    select: TRANSACTION_SELECT,
                });
            }

            if (items && items.length > 0) {
                const normalizedItems = normalizeTransactionItems(items);
                const priced = await TransactionPricingService.priceItems(normalizedItems, requestor, tx);

                await tx.transactionItem.deleteMany({ where: { transactionId } });

                await tx.transactionItem.createMany({
                    data: priced.rows.map((item) => ({
                        ...item,
                        transactionId,
                    })),
                });

                nextTransaction = await tx.transaction.update({
                    where: { id: transactionId },
                    data: {
                        totalPrice: priced.totalPrice,
                        discount: priced.discount,
                    },
                    select: TRANSACTION_SELECT,
                });
            }

            return nextTransaction;
        });

        return updated;
    },

    async deleteTransaction(requestor: Requestor, transactionId: number): Promise<void> {
        const branchId = resolveBranchId(requestor);

        const [existing] = await TransactionModel.getTransactions({
            where: { id: transactionId, branchId },
            take: 1,
        });

        if (!existing) {
            throw new HttpError(404, "Transaction not found");
        }

        await prisma.$transaction([
            prisma.transactionItem.deleteMany({ where: { transactionId } }),
            prisma.transaction.delete({ where: { id: transactionId } }),
        ]);
    },
};
