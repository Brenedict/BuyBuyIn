// General Imports
import type { User } from "@buybuyin/shared/prisma/browser";
import type { Prisma } from "@buybuyin/shared/prisma/client";
import { OfferType } from "@buybuyin/shared/prisma/enums";

// Models
import BranchWideOfferModel from "../models/branchWideOffer.model";
import BranchInventoryModel from "../models/branchInventory.model";

// Prisma config
import prisma from "../config/prisma.config";

// Utils
import { HttpError } from "../utils/error.util";
import {
    calculateOverallDiscount,
    resolveProductUnitPrice,
    roundMoney,
    sumLineSubtotals,
    type PricableLine,
} from "../utils/offerPricing.util";

// ----------------------------- TYPES -----------------------------------------------------

export type PricingRequestor = Pick<User, "id" | "role" | "businessId" | "branchId">;

export type PricingItem = {
    productId: number | null;
    branchWideOfferId: number | null;
    quantity: number;
    isBundle?: boolean;
};

export type PricedItem = {
    productId: number | null;
    branchWideOfferId: number | null;
    quantity: number;
    isBundle: boolean;
    currentPrice: number;
};

export type PricedItems = {
    rows: PricedItem[];
    productSubtotal: number;
    /** Total discount applied (overall offer + manual/senior discount). */
    discount: number;
    /** Overall-offer discount portion (excludes manual/senior discount). */
    overallOfferDiscount: number;
    totalPrice: number;
};

// ----------------------------- PRIVATE FUNCTIONS -----------------------------------------

const resolveBusinessId = (requestor: PricingRequestor): number => {
    if (requestor.businessId === null || requestor.businessId === undefined) {
        throw new HttpError(403, "User is not attached to a business");
    }

    return requestor.businessId;
};

const resolveBranchId = (requestor: PricingRequestor): number => {
    if (requestor.branchId === null || requestor.branchId === undefined) {
        throw new HttpError(403, "User is not attached to a branch");
    }

    return requestor.branchId;
};

const computeDiscountedUnitPrice = (
    price: number,
    discountType: "PERCENTAGE" | "FIXED_VALUE",
    value: number
): number => {
    const discounted = discountType === "FIXED_VALUE" ? price - value : price * (1 - value / 100);
    return Math.max(0, roundMoney(discounted));
};

type ActiveOfferRow = Awaited<ReturnType<typeof BranchInventoryModel.getActiveIndividualOffersForProducts>>[number];

const getBestIndividualOfferUnitPrice = (
    shelfPrice: number,
    basePrice: number,
    quantity: number,
    rows: ActiveOfferRow[]
): number | null => {
    let bestUnitPrice: number | null = null;
    let bestBasePrice: number | null = null;
    let bestOfferId: number | null = null;

    for (const row of rows) {
        const branchStatus = row.branchWideOffer.branchWideOfferBranches[0]?.branchOfferStatus ?? "ENABLED";
        if (branchStatus === "DISABLED") continue;
        if (quantity < row.requiredQuantity) continue;

        const candidateUnitPrice = computeDiscountedUnitPrice(shelfPrice, row.discountType, row.unitDiscountValue);
        const candidateBasePrice = computeDiscountedUnitPrice(basePrice, row.discountType, row.unitDiscountValue);
        const candidateOfferId = row.branchWideOffer.id;

        const isBetter =
            bestUnitPrice === null ||
            candidateUnitPrice < bestUnitPrice ||
            (candidateUnitPrice === bestUnitPrice &&
                (bestBasePrice === null || candidateBasePrice < bestBasePrice)) ||
            (candidateUnitPrice === bestUnitPrice &&
                candidateBasePrice === bestBasePrice &&
                (bestOfferId === null || candidateOfferId < bestOfferId));

        if (isBetter) {
            bestUnitPrice = candidateUnitPrice;
            bestBasePrice = candidateBasePrice;
            bestOfferId = candidateOfferId;
        }
    }

    return bestUnitPrice;
};

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export const priceItems = async (
    items: PricingItem[],
    requestor: PricingRequestor,
    db: Prisma.TransactionClient = prisma,
    now: Date = new Date(),
    manualDiscount: number = 0
): Promise<PricedItems> => {
    const businessId = resolveBusinessId(requestor);
    const branchId = resolveBranchId(requestor);

    const productIds = [
        ...new Set(items.filter((item) => item.productId !== null).map((item) => item.productId as number)),
    ];
    const offerIds = items
        .filter((item) => item.branchWideOfferId !== null)
        .map((item) => item.branchWideOfferId as number);

    if (offerIds.length > 1) {
        throw new HttpError(400, "Only one branch-wide offer can be applied to a transaction.");
    }

    const products =
        productIds.length > 0
            ? await db.product.findMany({
                  where: { id: { in: productIds } },
                  select: { id: true, businessId: true, shelfPrice: true, basePrice: true },
              })
            : [];
    const productById = new Map(products.map((product) => [product.id, product]));

    const activeOfferRows =
        productIds.length > 0
            ? await BranchInventoryModel.getActiveIndividualOffersForProducts(branchId, productIds, now)
            : [];
    const activeOfferRowsByProductId = new Map<number, ActiveOfferRow[]>();
    for (const row of activeOfferRows) {
        const existing = activeOfferRowsByProductId.get(row.productId) ?? [];
        existing.push(row);
        activeOfferRowsByProductId.set(row.productId, existing);
    }

    const offerId = offerIds[0];
    const offer =
        offerId === undefined
            ? null
            : await db.branchWideOffer.findFirst({
                  where: { id: offerId, ...BranchWideOfferModel.getVisibleWhere(businessId, branchId) },
                  select: {
                      id: true,
                      offerType: true,
                      offerStatus: true,
                      startDate: true,
                      endDate: true,
                      discountType: true,
                      overallDiscountValue: true,
                      branchWideOfferBranches: {
                          where: { branchId },
                          select: { branchOfferStatus: true },
                          take: 1,
                      },
                  },
              });

    if (offerId !== undefined && !offer) {
        throw new HttpError(404, "Offer not found");
    }

    if (offer && offer.offerType !== OfferType.OVERALL) {
        throw new HttpError(400, "Only overall offers can be applied as transaction discounts.");
    }

    if (offer && offer.branchWideOfferBranches[0]?.branchOfferStatus === "DISABLED") {
        throw new HttpError(400, "Offer is disabled for this branch");
    }

    for (const item of items) {
        if (item.productId === null) {
            continue;
        }

        const product = productById.get(item.productId);

        if (!product) {
            throw new HttpError(404, "Product not found");
        }

        if (product.businessId !== businessId) {
            throw new HttpError(400, "Product not found in your business");
        }
    }

    const resolveEffectiveProductUnitPrice = (
        product: { id: number; shelfPrice: number; basePrice: number },
        quantity: number
    ): number => {
        const baseUnitPrice = resolveProductUnitPrice(product);
        const rows = activeOfferRowsByProductId.get(product.id) ?? [];
        return getBestIndividualOfferUnitPrice(baseUnitPrice, product.basePrice, quantity, rows) ?? baseUnitPrice;
    };

    const productLines: PricableLine[] = items.flatMap((item) => {
        if (item.productId === null) {
            return [];
        }

        const product = productById.get(item.productId);

        return product
            ? [{ currentPrice: resolveEffectiveProductUnitPrice(product, item.quantity), quantity: item.quantity }]
            : [];
    });
    const productSubtotal = roundMoney(sumLineSubtotals(productLines));
    const overallOfferDiscount = offer ? calculateOverallDiscount(productSubtotal, offer, now) : 0;
    // Manual/senior discount is client-requested (e.g. PWD/Senior 20%). Never trust the amount
    // beyond the remaining subtotal after the overall offer discount.
    const manual = roundMoney(
        Math.min(Math.max(0, manualDiscount), Math.max(0, roundMoney(productSubtotal - overallOfferDiscount)))
    );
    const discount = roundMoney(overallOfferDiscount + manual);
    const totalPrice = roundMoney(Math.max(0, productSubtotal - discount));

    const rows: PricedItem[] = items.map((item): PricedItem => {
        if (item.branchWideOfferId !== null) {
            return {
                productId: null,
                branchWideOfferId: item.branchWideOfferId,
                quantity: 1,
                isBundle: true,
                currentPrice: discount,
            };
        }

        const product = productById.get(item.productId as number);
        if (!product) {
            return {
                productId: item.productId,
                branchWideOfferId: null,
                quantity: item.quantity,
                isBundle: item.isBundle ?? false,
                currentPrice: 0,
            };
        }

        return {
            productId: item.productId,
            branchWideOfferId: null,
            quantity: item.quantity,
            isBundle: item.isBundle ?? false,
            currentPrice: resolveEffectiveProductUnitPrice(product, item.quantity),
        };
    });

    return { rows, productSubtotal, discount, overallOfferDiscount, totalPrice };
};

export const recalculateTransaction = async (
    transactionId: number,
    requestor: PricingRequestor,
    tx?: Prisma.TransactionClient
) => {
    const recalculate = async (db: Prisma.TransactionClient) => {
        const [transaction, items] = await Promise.all([
            db.transaction.findUnique({
                where: { id: transactionId },
                select: { discount: true },
            }),
            db.transactionItem.findMany({
                where: { transactionId },
                select: { productId: true, branchWideOfferId: true, quantity: true, isBundle: true },
            }),
        ]);

        const priced = await priceItems(
            items.map((item) => ({
                productId: item.productId,
                branchWideOfferId: item.branchWideOfferId,
                quantity: item.quantity,
                isBundle: item.isBundle,
            })),
            requestor,
            db
        );

        // No schema field for manual/senior discount: preserve any existing discount that is not
        // explained by the currently computed overall-offer discount (capped to remaining subtotal).
        const existingDiscount = transaction?.discount ?? 0;
        const manual = roundMoney(
            Math.min(
                Math.max(0, roundMoney(existingDiscount - priced.overallOfferDiscount)),
                Math.max(0, roundMoney(priced.productSubtotal - priced.overallOfferDiscount))
            )
        );
        const discount = roundMoney(priced.overallOfferDiscount + manual);
        const totalPrice = roundMoney(Math.max(0, priced.productSubtotal - discount));

        return db.transaction.update({
            where: { id: transactionId },
            data: { discount, totalPrice },
        });
    };

    return tx ? recalculate(tx) : prisma.$transaction((db) => recalculate(db));
};

export default {
    priceItems,
    recalculateTransaction,
};
