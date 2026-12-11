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

const assertOverallOfferPricingInputs = (
    offer: OverallOfferForPricing,
    now: Date
): { discountType: DiscountType; value: number } => {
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

    if (offer.discountType !== DiscountType.PERCENTAGE && offer.discountType !== DiscountType.FIXED_VALUE) {
        throw new HttpError(400, "Offer has an unsupported discount type");
    }

    return { discountType: offer.discountType, value: offer.overallDiscountValue };
};

// Overall offers discount each standalone unit individually (never once per transaction).
export const calculateOverallDiscountedUnitPrice = (
    baseUnitPrice: number,
    offer: OverallOfferForPricing,
    now: Date = new Date()
): number => {
    const { discountType, value } = assertOverallOfferPricingInputs(offer, now);
    const discounted =
        discountType === DiscountType.FIXED_VALUE ? baseUnitPrice - value : baseUnitPrice * (1 - value / 100);

    return Math.max(0, roundMoney(discounted));
};

export const calculateOverallDiscount = (
    lines: PricableLine[],
    offer: OverallOfferForPricing,
    now: Date = new Date()
): number => {
    assertOverallOfferPricingInputs(offer, now);

    const baseSubtotal = sumLineSubtotals(lines);
    const discount = lines.reduce(
        (sum, line) =>
            sum +
            (line.currentPrice - calculateOverallDiscountedUnitPrice(line.currentPrice, offer, now)) * line.quantity,
        0
    );

    return roundMoney(Math.min(Math.max(discount, 0), Math.max(baseSubtotal, 0)));
};
