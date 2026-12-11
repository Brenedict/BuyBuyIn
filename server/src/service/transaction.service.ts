// General Imports
import type { TransactionUpdateInput, TransactionWhereInput } from "@buybuyin/shared/prisma/models";
import type { User } from "@buybuyin/shared/prisma/browser";
import { Prisma } from "@buybuyin/shared/prisma/client";
import { OfferType } from "@buybuyin/shared/prisma/enums";
import type {
    TransactionFormCreateType,
    TransactionFormUpdateType,
    TransactionQueryType,
    TransactionSyncBatchType,
    TransactionSyncItemType,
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

type ExpandableRow = {
    productId: number | null;
    branchWideOfferId?: number | null;
    quantity: number;
    isBundle?: boolean;
};

const expandRowsToProductQuantities = async (db: Prisma.TransactionClient | typeof prisma, rows: ExpandableRow[]) => {
    const quantities = new Map<number, number>();
    const bundleProductIds = new Set<number>();

    const bundleOfferIds = [
        ...new Set(
            rows.flatMap((row) => (row.productId === null && row.branchWideOfferId ? [row.branchWideOfferId] : []))
        ),
    ];
    const offers =
        bundleOfferIds.length > 0
            ? await db.branchWideOffer.findMany({
                  where: { id: { in: bundleOfferIds } },
                  select: {
                      id: true,
                      offerType: true,
                      branchWideOfferProducts: {
                          select: { productId: true, requiredQuantity: true },
                      },
                  },
              })
            : [];
    const offerById = new Map(offers.map((offer) => [offer.id, offer]));

    for (const row of rows) {
        if (row.productId !== null) {
            quantities.set(row.productId, (quantities.get(row.productId) ?? 0) + row.quantity);
            continue;
        }

        if (!row.branchWideOfferId) continue;

        const offer = offerById.get(row.branchWideOfferId);
        if (!offer || offer.offerType !== OfferType.INDIVIDUAL) continue;

        for (const component of offer.branchWideOfferProducts) {
            bundleProductIds.add(component.productId);
            const needed = component.requiredQuantity * row.quantity;
            quantities.set(component.productId, (quantities.get(component.productId) ?? 0) + needed);
        }
    }

    return {
        productQuantities: [...quantities.entries()].sort(([productIdA], [productIdB]) => productIdA - productIdB),
        bundleProductIds,
    };
};

const decreaseInventory = async (tx: Prisma.TransactionClient, branchId: number, items: ExpandableRow[]) => {
    const { productQuantities, bundleProductIds } = await expandRowsToProductQuantities(tx, items);

    for (const [productId, quantity] of productQuantities) {
        const inventory = await tx.branchInventoryItem.findFirst({
            where: { branchId, productId },
            select: { id: true, product: { select: { productName: true } } },
        });

        if (!inventory) {
            if (bundleProductIds.has(productId)) {
                throw new HttpError(400, "Not enough stock for a bundle component in this transaction.");
            }
            throw new HttpError(409, "A product in this transaction is not stocked at this branch.");
        }

        const updated = await tx.branchInventoryItem.updateMany({
            where: { id: inventory.id, quantity: { gte: quantity } },
            data: { quantity: { decrement: quantity } },
        });

        if (updated.count !== 1) {
            const productName = inventory.product?.productName ?? "this product";
            if (bundleProductIds.has(productId)) {
                throw new HttpError(400, `Not enough stock for ${productName} required by bundle offer.`);
            }
            throw new HttpError(409, `Not enough stock for ${productName}.`);
        }
    }
};

const increaseInventory = async (tx: Prisma.TransactionClient, branchId: number, items: ExpandableRow[]) => {
    const { productQuantities } = await expandRowsToProductQuantities(tx, items);

    for (const [productId, quantity] of productQuantities) {
        await tx.branchInventoryItem.updateMany({
            where: { branchId, productId },
            data: { quantity: { increment: quantity } },
        });
    }
};

type SyncItemResult = {
    idempotencyKey: string;
    status: "synced" | "duplicate" | "conflict" | "error";
    transactionId?: number;
    message?: string;
    conflicts?: Array<{ productId: number; requested: number; available: number }>;
};

type InventoryRow = { id: number; productId: number | null; quantity: number };

const syncSingleTransaction = async (
    requestor: Requestor,
    item: TransactionSyncItemType,
    branchId: number
): Promise<SyncItemResult> => {
    if (item.paymentMethod !== "CASH") {
        return {
            idempotencyKey: item.idempotencyKey,
            status: "error",
            message: "Only CASH transactions can be synced offline.",
        };
    }

    const existing = await TransactionModel.getTransactionByIdempotencyKey(item.idempotencyKey);
    if (existing) {
        if (existing.branch?.id !== branchId) {
            return {
                idempotencyKey: item.idempotencyKey,
                status: "error",
                message: "Idempotency key already used by another branch.",
            };
        }
        return {
            idempotencyKey: item.idempotencyKey,
            status: "duplicate",
            transactionId: existing.id,
            message: "Transaction already synced.",
        };
    }

    const normalizedItems = normalizeTransactionItems(item.items);

    let priced: Awaited<ReturnType<typeof TransactionPricingService.priceItems>>;
    try {
        priced = await TransactionPricingService.priceItems(
            normalizedItems,
            requestor,
            prisma,
            item.dateofTransaction ?? new Date(),
            item.discount ?? 0
        );
    } catch (error) {
        return {
            idempotencyKey: item.idempotencyKey,
            status: "error",
            message: error instanceof Error ? error.message : "Failed to price synced transaction.",
        };
    }

    const { productQuantities } = await expandRowsToProductQuantities(prisma, priced.rows);
    const soldByProduct = new Map(productQuantities);
    const productIds = [...soldByProduct.keys()];

    try {
        const result = await prisma.$transaction(async (tx) => {
            // Re-check inside tx to reduce race window; unique constraint is the final guard.
            const duplicate = await tx.transaction.findUnique({
                where: { idempotencyKey: item.idempotencyKey },
                select: { id: true, branchId: true },
            });
            if (duplicate) {
                if (duplicate.branchId !== branchId) {
                    throw new HttpError(409, "Idempotency key already used by another branch.");
                }
                return { kind: "duplicate" as const, transactionId: duplicate.id };
            }

            const conflicts: Array<{ productId: number; requested: number; available: number }> = [];

            if (productIds.length > 0) {
                const inventoryRows = await tx.$queryRaw<InventoryRow[]>(
                    Prisma.sql`
                        SELECT id, "productId", quantity
                        FROM "BranchInventoryItem"
                        WHERE "branchId" = ${branchId} AND "productId" IN (${Prisma.join(productIds)})
                        FOR UPDATE
                    `
                );
                const inventoryByProductId = new Map<number, InventoryRow>();
                for (const row of inventoryRows) {
                    if (row.productId !== null) inventoryByProductId.set(row.productId, row);
                }

                for (const [productId, soldQty] of soldByProduct.entries()) {
                    const inventory = inventoryByProductId.get(productId);
                    if (!inventory) {
                        conflicts.push({ productId, requested: soldQty, available: 0 });
                        continue;
                    }
                    if (inventory.quantity < soldQty) {
                        conflicts.push({ productId, requested: soldQty, available: inventory.quantity });
                    }
                }

                // Never drop a collected cash sale: clamp stock to zero instead of rejecting.
                for (const [productId, soldQty] of soldByProduct.entries()) {
                    const inventory = inventoryByProductId.get(productId);
                    if (!inventory) continue;
                    const nextQuantity = Math.max(0, inventory.quantity - soldQty);
                    await tx.branchInventoryItem.update({
                        where: { id: inventory.id },
                        data: { quantity: nextQuantity },
                    });
                }
            }

            const created = await tx.transaction.create({
                data: {
                    totalPrice: priced.totalPrice,
                    dateofTransaction: item.dateofTransaction ?? new Date(),
                    paymentMethod: "CASH",
                    status: conflicts.length > 0 ? "PENDING" : "COMPLETE",
                    discount: priced.discount,
                    branchId,
                    userId: requestor.id,
                    idempotencyKey: item.idempotencyKey,
                    syncedAt: new Date(),
                    syncOrigin: "OFFLINE",
                },
                select: { id: true },
            });

            await tx.transactionItem.createMany({
                data: priced.rows.map((row) => ({
                    ...row,
                    transactionId: created.id,
                })),
            });

            return {
                kind: "created" as const,
                transactionId: created.id,
                conflicts,
            };
        });

        if (result.kind === "duplicate") {
            return {
                idempotencyKey: item.idempotencyKey,
                status: "duplicate",
                transactionId: result.transactionId,
                message: "Transaction already synced.",
            };
        }

        if (result.conflicts.length > 0) {
            return {
                idempotencyKey: item.idempotencyKey,
                status: "conflict",
                transactionId: result.transactionId,
                message:
                    "Transaction synced with inventory conflicts; stock was clamped and transaction marked PENDING.",
                conflicts: result.conflicts,
            };
        }

        return {
            idempotencyKey: item.idempotencyKey,
            status: "synced",
            transactionId: result.transactionId,
        };
    } catch (error) {
        // Unique constraint race: treat as duplicate.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            const duplicate = await TransactionModel.getTransactionByIdempotencyKey(item.idempotencyKey);
            if (duplicate && duplicate.branch?.id !== branchId) {
                return {
                    idempotencyKey: item.idempotencyKey,
                    status: "error",
                    message: "Idempotency key already used by another branch.",
                };
            }
            return {
                idempotencyKey: item.idempotencyKey,
                status: "duplicate",
                transactionId: duplicate?.id,
                message: "Transaction already synced.",
            };
        }

        const message = error instanceof Error ? error.message : "Failed to sync transaction.";
        return {
            idempotencyKey: item.idempotencyKey,
            status: "error",
            message,
        };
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

        if (input.idempotencyKey) {
            const existing = await TransactionModel.getTransactionByIdempotencyKey(input.idempotencyKey);
            if (existing) {
                if (existing.branch?.id !== branchId) {
                    throw new HttpError(409, "Idempotency key already used by another branch.");
                }
                return existing;
            }
        }

        const normalizedItems = normalizeTransactionItems(input.items);
        const priced = await TransactionPricingService.priceItems(
            normalizedItems,
            requestor,
            prisma,
            new Date(),
            input.discount ?? 0
        );

        try {
            const transaction = await prisma.$transaction(async (tx) => {
                if (input.idempotencyKey) {
                    const duplicate = await tx.transaction.findUnique({
                        where: { idempotencyKey: input.idempotencyKey },
                        select: TRANSACTION_SELECT,
                    });
                    if (duplicate) {
                        if (duplicate.branch?.id !== branchId) {
                            throw new HttpError(409, "Idempotency key already used by another branch.");
                        }
                        return duplicate;
                    }
                }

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
                        ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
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
        } catch (error) {
            if (
                input.idempotencyKey &&
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2002"
            ) {
                const duplicate = await TransactionModel.getTransactionByIdempotencyKey(input.idempotencyKey);
                if (duplicate) {
                    if (duplicate.branch?.id !== branchId) {
                        throw new HttpError(409, "Idempotency key already used by another branch.");
                    }
                    return duplicate;
                }
            }
            throw error;
        }
    },

    async syncTransactions(requestor: Requestor, input: TransactionSyncBatchType) {
        const branchId = resolveBranchId(requestor);
        const results: SyncItemResult[] = [];

        for (const item of input.transactions) {
            const result = await syncSingleTransaction(requestor, item, branchId);
            results.push(result);
        }

        return { results };
    },

    async createPendingPaymentTransaction(
        requestor: Requestor,
        input: TransactionFormCreateType
    ): Promise<TransactionRow> {
        if (input.paymentMethod === "CASH") {
            throw new HttpError(400, "Cash payments do not use gateway checkout.");
        }

        const branchId = resolveBranchId(requestor);
        const normalizedItems = normalizeTransactionItems(input.items);
        const priced = await TransactionPricingService.priceItems(
            normalizedItems,
            requestor,
            prisma,
            new Date(),
            input.discount ?? 0
        );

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
                select: { productId: true, branchWideOfferId: true, quantity: true, isBundle: true },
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
