// General Imports
import type { User } from "@buybuyin/shared/prisma/browser";
import type { Prisma } from "@buybuyin/shared/prisma/client";
import { OfferType } from "@buybuyin/shared/prisma/enums";

// Models
import BranchWideOfferModel from "../models/branchWideOffer.model";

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
    discount: number;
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

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export const priceItems = async (
    items: PricingItem[],
    requestor: PricingRequestor,
    db: Prisma.TransactionClient = prisma,
    now: Date = new Date()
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
                  select: { id: true, businessId: true, shelfPrice: true },
              })
            : [];
    const productById = new Map(products.map((product) => [product.id, product]));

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

    const productLines: PricableLine[] = items.flatMap((item) => {
        if (item.productId === null) {
            return [];
        }

        const product = productById.get(item.productId);

        return product ? [{ currentPrice: resolveProductUnitPrice(product), quantity: item.quantity }] : [];
    });
    const productSubtotal = roundMoney(sumLineSubtotals(productLines));
    const discount = offer ? calculateOverallDiscount(productSubtotal, offer, now) : 0;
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

        return {
            productId: item.productId,
            branchWideOfferId: null,
            quantity: item.quantity,
            isBundle: item.isBundle ?? false,
            currentPrice: product ? resolveProductUnitPrice(product) : 0,
        };
    });

    return { rows, productSubtotal, discount, totalPrice };
};

export const recalculateTransaction = async (
    transactionId: number,
    requestor: PricingRequestor,
    tx?: Prisma.TransactionClient
) => {
    const recalculate = async (db: Prisma.TransactionClient) => {
        const items = await db.transactionItem.findMany({
            where: { transactionId },
            select: { productId: true, branchWideOfferId: true, quantity: true, isBundle: true },
        });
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

        return db.transaction.update({
            where: { id: transactionId },
            data: { discount: priced.discount, totalPrice: priced.totalPrice },
        });
    };

    return tx ? recalculate(tx) : prisma.$transaction((db) => recalculate(db));
};

export default {
    priceItems,
    recalculateTransaction,
};
