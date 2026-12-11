// General Imports
import type { User } from "@buybuyin/shared/prisma/browser";
import type { Prisma } from "@buybuyin/shared/prisma/client";
import { OfferStatusType, OfferType } from "@buybuyin/shared/prisma/enums";

// Models
import BranchWideOfferModel from "../models/branchWideOffer.model";

// Prisma config
import prisma from "../config/prisma.config";

// Utils
import { HttpError } from "../utils/error.util";
import {
    calculateOverallDiscount,
    calculateOverallDiscountedUnitPrice,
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
    /** Base standalone subtotal before any overall-offer discount. */
    productSubtotal: number;
    /** Standalone product lines only; excludes bundle lines. */
    bundleSubtotal: number;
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
    const offerIds = [
        ...new Set(
            items.filter((item) => item.branchWideOfferId !== null).map((item) => item.branchWideOfferId as number)
        ),
    ];

    const products =
        productIds.length > 0
            ? await db.product.findMany({
                  where: { id: { in: productIds } },
                  select: { id: true, businessId: true, shelfPrice: true, basePrice: true },
              })
            : [];
    const productById = new Map(products.map((product) => [product.id, product]));

    const offers =
        offerIds.length > 0
            ? await db.branchWideOffer.findMany({
                  where: { id: { in: offerIds }, ...BranchWideOfferModel.getVisibleWhere(businessId, branchId) },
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
                      branchWideOfferProducts: {
                          select: {
                              productId: true,
                              requiredQuantity: true,
                              unitDiscountValue: true,
                              discountType: true,
                              product: { select: { businessId: true, shelfPrice: true } },
                          },
                      },
                  },
              })
            : [];
    const offerById = new Map(offers.map((offer) => [offer.id, offer]));

    for (const offerId of offerIds) {
        if (!offerById.has(offerId)) {
            throw new HttpError(404, "Offer not found");
        }
    }

    let overallOffer: (typeof offers)[number] | null = null;
    const bundleUnitPriceByOfferId = new Map<number, number>();
    const seenBundleOfferIds = new Set<number>();

    for (const item of items) {
        if (item.branchWideOfferId === null) continue;

        const offer = offerById.get(item.branchWideOfferId) as (typeof offers)[number];

        if (offer.offerStatus !== OfferStatusType.ENABLED) {
            throw new HttpError(400, "Offer is not enabled");
        }
        if (offer.startDate.getTime() > now.getTime()) {
            throw new HttpError(400, "Offer has not started yet");
        }
        if (offer.endDate.getTime() < now.getTime()) {
            throw new HttpError(400, "Offer has ended");
        }
        if (offer.branchWideOfferBranches[0]?.branchOfferStatus === "DISABLED") {
            throw new HttpError(400, "Offer is disabled for this branch");
        }

        if (offer.offerType === OfferType.OVERALL) {
            if (overallOffer !== null) {
                throw new HttpError(400, "Only one overall offer can be applied to a transaction.");
            }
            overallOffer = offer;
            continue;
        }

        if (seenBundleOfferIds.has(offer.id)) {
            throw new HttpError(400, "Duplicate bundle offer in transaction.");
        }
        seenBundleOfferIds.add(offer.id);

        if (offer.branchWideOfferProducts.length === 0) {
            throw new HttpError(400, "Bundle offer has no products");
        }

        let bundleUnitPrice = 0;
        for (const component of offer.branchWideOfferProducts) {
            if (component.product.businessId !== businessId) {
                throw new HttpError(400, "Bundle product not found in your business");
            }
            const discounted = computeDiscountedUnitPrice(
                component.product.shelfPrice,
                component.discountType,
                component.unitDiscountValue
            );
            bundleUnitPrice += discounted * component.requiredQuantity;
        }
        bundleUnitPriceByOfferId.set(offer.id, roundMoney(bundleUnitPrice));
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
    const bundleSubtotal = roundMoney(
        items.reduce((sum, item) => {
            if (item.branchWideOfferId === null) return sum;
            const unitPrice = bundleUnitPriceByOfferId.get(item.branchWideOfferId);
            return unitPrice === undefined ? sum : sum + unitPrice * item.quantity;
        }, 0)
    );
    const overallOfferDiscount = overallOffer ? calculateOverallDiscount(productLines, overallOffer, now) : 0;
    // Manual discount is capped to the overall-discounted standalone subtotal.
    const manual = roundMoney(
        Math.min(Math.max(0, manualDiscount), Math.max(0, roundMoney(productSubtotal - overallOfferDiscount)))
    );
    const discount = roundMoney(overallOfferDiscount + manual);
    const totalPrice = roundMoney(Math.max(0, productSubtotal + bundleSubtotal - discount));

    const rows: PricedItem[] = items.map((item): PricedItem => {
        if (item.branchWideOfferId !== null) {
            const offer = offerById.get(item.branchWideOfferId);
            if (offer?.offerType === OfferType.OVERALL) {
                // Marker row only: the discount already lives in the discounted product row prices.
                return {
                    productId: null,
                    branchWideOfferId: item.branchWideOfferId,
                    quantity: 1,
                    isBundle: true,
                    currentPrice: 0,
                };
            }
            return {
                productId: null,
                branchWideOfferId: item.branchWideOfferId,
                quantity: item.quantity,
                isBundle: true,
                currentPrice: bundleUnitPriceByOfferId.get(item.branchWideOfferId) ?? 0,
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

        const baseUnitPrice = resolveProductUnitPrice(product);

        return {
            productId: item.productId,
            branchWideOfferId: null,
            quantity: item.quantity,
            isBundle: item.isBundle ?? false,
            currentPrice: overallOffer
                ? calculateOverallDiscountedUnitPrice(baseUnitPrice, overallOffer, now)
                : baseUnitPrice,
        };
    });

    return { rows, productSubtotal, bundleSubtotal, discount, overallOfferDiscount, totalPrice };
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

        const existingDiscount = transaction?.discount ?? 0;
        const manual = roundMoney(
            Math.min(
                Math.max(0, roundMoney(existingDiscount - priced.overallOfferDiscount)),
                Math.max(0, roundMoney(priced.productSubtotal - priced.overallOfferDiscount))
            )
        );
        const discount = roundMoney(priced.overallOfferDiscount + manual);
        const totalPrice = roundMoney(Math.max(0, priced.productSubtotal + priced.bundleSubtotal - discount));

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
