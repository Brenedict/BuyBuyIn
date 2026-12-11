import { describe, expect, it } from "@jest/globals";
import { DiscountType, OfferStatusType, OfferType, RoleType } from "@buybuyin/shared/prisma/enums";

import TransactionPricingService from "../../src/service/transactionPricing.service";

const requestor = { id: 1, role: RoleType.CASHIER, businessId: 1, branchId: 1 };
const now = new Date("2026-06-15T12:00:00.000Z");

const products = [
    { id: 1, businessId: 1, shelfPrice: 100, basePrice: 80 },
    { id: 2, businessId: 1, shelfPrice: 50, basePrice: 40 },
];

const overallOffer = (discountType: DiscountType, overallDiscountValue: number) => ({
    id: 10,
    offerType: OfferType.OVERALL,
    offerStatus: OfferStatusType.ENABLED,
    startDate: new Date("2026-01-01T00:00:00.000Z"),
    endDate: new Date("2026-12-31T00:00:00.000Z"),
    discountType,
    overallDiscountValue,
    branchWideOfferBranches: [],
    branchWideOfferProducts: [],
});

const bundleOffer = {
    id: 20,
    offerType: OfferType.INDIVIDUAL,
    offerStatus: OfferStatusType.ENABLED,
    startDate: new Date("2026-01-01T00:00:00.000Z"),
    endDate: new Date("2026-12-31T00:00:00.000Z"),
    discountType: null,
    overallDiscountValue: null,
    branchWideOfferBranches: [],
    branchWideOfferProducts: [
        {
            productId: 2,
            requiredQuantity: 2,
            unitDiscountValue: 10,
            discountType: DiscountType.PERCENTAGE,
            product: { businessId: 1, shelfPrice: 50 },
        },
    ],
};

const buildDb = (offers: unknown[]) => ({
    product: {
        findMany: async ({ where }: { where: { id: { in: number[] } } }) =>
            products.filter((product) => where.id.in.includes(product.id)),
    },
    branchWideOffer: {
        findMany: async ({ where }: { where: { id: { in: number[] } } }) =>
            (offers as Array<{ id: number }>).filter((offer) => where.id.in.includes(offer.id)),
    },
});

const overallItem = { productId: null, branchWideOfferId: 10, quantity: 1, isBundle: true };
const bundleItem = { productId: null, branchWideOfferId: 20, quantity: 1, isBundle: true };

describe("priceItems overall offer (per-item)", () => {
    it("applies a percentage overall offer per standalone unit", async () => {
        const priced = await TransactionPricingService.priceItems(
            [{ productId: 1, branchWideOfferId: null, quantity: 2 }, overallItem],
            requestor,
            buildDb([overallOffer(DiscountType.PERCENTAGE, 10)]) as never,
            now
        );

        expect(priced.productSubtotal).toBe(200);
        expect(priced.overallOfferDiscount).toBe(20);
        expect(priced.discount).toBe(20);
        expect(priced.totalPrice).toBe(180);
        expect(priced.rows).toContainEqual(expect.objectContaining({ productId: 1, quantity: 2, currentPrice: 90 }));
    });

    it("applies a fixed overall offer per unit so quantity multiplies the discount", async () => {
        const priced = await TransactionPricingService.priceItems(
            [{ productId: 1, branchWideOfferId: null, quantity: 3 }, overallItem],
            requestor,
            buildDb([overallOffer(DiscountType.FIXED_VALUE, 10)]) as never,
            now
        );

        expect(priced.rows).toContainEqual(expect.objectContaining({ productId: 1, quantity: 3, currentPrice: 90 }));
        expect(priced.overallOfferDiscount).toBe(30);
        expect(priced.totalPrice).toBe(270);
    });

    it("floors a fixed overall discount at zero per unit", async () => {
        const priced = await TransactionPricingService.priceItems(
            [{ productId: 1, branchWideOfferId: null, quantity: 2 }, overallItem],
            requestor,
            buildDb([overallOffer(DiscountType.FIXED_VALUE, 150)]) as never,
            now
        );

        expect(priced.rows).toContainEqual(expect.objectContaining({ productId: 1, quantity: 2, currentPrice: 0 }));
        expect(priced.overallOfferDiscount).toBe(200);
        expect(priced.totalPrice).toBe(0);
    });

    it("excludes bundle lines from the overall offer", async () => {
        // Bundle component: 50 shelf at 10% off x2 = 90 bundle unit price, untouched by the overall offer.
        const priced = await TransactionPricingService.priceItems(
            [{ productId: 1, branchWideOfferId: null, quantity: 1 }, bundleItem, overallItem],
            requestor,
            buildDb([overallOffer(DiscountType.FIXED_VALUE, 30), bundleOffer]) as never,
            now
        );

        expect(priced.rows).toContainEqual(expect.objectContaining({ productId: 1, quantity: 1, currentPrice: 70 }));
        expect(priced.rows).toContainEqual(
            expect.objectContaining({ branchWideOfferId: 20, quantity: 1, currentPrice: 90 })
        );
        expect(priced.bundleSubtotal).toBe(90);
        expect(priced.overallOfferDiscount).toBe(30);
        expect(priced.totalPrice).toBe(160);
    });

    it("caps the manual discount to the overall-discounted standalone subtotal", async () => {
        const priced = await TransactionPricingService.priceItems(
            [{ productId: 1, branchWideOfferId: null, quantity: 1 }, bundleItem, overallItem],
            requestor,
            buildDb([overallOffer(DiscountType.FIXED_VALUE, 30), bundleOffer]) as never,
            now,
            999
        );

        // Discounted standalone subtotal is 70, so manual is capped at 70 and only the bundle remains payable.
        expect(priced.overallOfferDiscount).toBe(30);
        expect(priced.discount).toBe(100);
        expect(priced.totalPrice).toBe(90);
    });

    it("stores the overall offer as a zero-priced marker row without double-counting", async () => {
        const priced = await TransactionPricingService.priceItems(
            [{ productId: 1, branchWideOfferId: null, quantity: 2 }, overallItem],
            requestor,
            buildDb([overallOffer(DiscountType.PERCENTAGE, 10)]) as never,
            now
        );

        expect(priced.rows).toContainEqual({
            productId: null,
            branchWideOfferId: 10,
            quantity: 1,
            isBundle: true,
            currentPrice: 0,
        });
        const rowTotal = priced.rows.reduce((sum, row) => sum + row.currentPrice * row.quantity, 0);
        expect(rowTotal).toBe(priced.totalPrice);
    });

    it("keeps base unit prices when no overall offer is applied", async () => {
        const priced = await TransactionPricingService.priceItems(
            [{ productId: 1, branchWideOfferId: null, quantity: 2 }],
            requestor,
            buildDb([]) as never,
            now
        );

        expect(priced.rows).toContainEqual(expect.objectContaining({ productId: 1, quantity: 2, currentPrice: 100 }));
        expect(priced.overallOfferDiscount).toBe(0);
        expect(priced.totalPrice).toBe(200);
    });
});
