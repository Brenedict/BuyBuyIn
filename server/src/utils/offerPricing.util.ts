// General Imports
import type { BranchWideOffer, Product } from "@buybuyin/shared/prisma/browser";
import { DiscountType, OfferStatusType } from "@buybuyin/shared/prisma/enums";

// Utils
import { HttpError } from "./error.util";

// ----------------------------- TYPES -----------------------------------------------------

export type OverallOfferForPricing = Pick<
    BranchWideOffer,
    "offerStatus" | "startDate" | "endDate" | "discountType" | "overallDiscountValue"
>;

export type PricableLine = { currentPrice: number; quantity: number };

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export const roundMoney = (value: number): number => Math.round(value * 100) / 100;

export const resolveProductUnitPrice = (product: Pick<Product, "shelfPrice">): number => product.shelfPrice;

export const sumLineSubtotals = (lines: PricableLine[]): number =>
    lines.reduce((sum, line) => sum + line.currentPrice * line.quantity, 0);

export const calculateOverallDiscount = (
    subtotal: number,
    offer: OverallOfferForPricing,
    now: Date = new Date()
): number => {
    if (offer.offerStatus !== OfferStatusType.ENABLED) {
        throw new HttpError(400, "Offer is not enabled");
    }

    if (offer.startDate.getTime() > now.getTime()) {
        throw new HttpError(400, "Offer has not started yet");
    }

    if (offer.endDate.getTime() < now.getTime()) {
        throw new HttpError(400, "Offer has ended");
    }

    if (offer.discountType === null || offer.discountType === undefined) {
        throw new HttpError(400, "Offer is missing a discount type");
    }

    if (offer.overallDiscountValue === null || offer.overallDiscountValue === undefined) {
        throw new HttpError(400, "Offer is missing an overall discount value");
    }

    let discount: number;

    switch (offer.discountType) {
        case DiscountType.PERCENTAGE:
            discount = subtotal * (offer.overallDiscountValue / 100);
            break;
        case DiscountType.FIXED_VALUE:
            discount = offer.overallDiscountValue;
            break;
        default:
            throw new HttpError(400, "Offer has an unsupported discount type");
    }

    return roundMoney(Math.min(Math.max(discount, 0), subtotal));
};
