import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { RoleType } from "@buybuyin/shared/prisma/enums";

import { prismaMock } from "../../jest.unit";
import TransactionPricingService from "../../src/service/transactionPricing.service";
import TransactionService from "../../src/service/transaction.service";

jest.mock("../../src/service/transactionPricing.service", () => ({
    __esModule: true,
    default: { priceItems: jest.fn() },
}));

const requestor = { id: 1, role: RoleType.CASHIER, businessId: 1, branchId: 1 };
const priced = {
    rows: [{ productId: 42, branchWideOfferId: null, quantity: 2, isBundle: false, currentPrice: 10 }],
    productSubtotal: 20,
    discount: 0,
    totalPrice: 20,
};

describe("cashier transaction inventory", () => {
    const tx = {
        branchInventoryItem: {
            findFirst: jest.fn(),
            updateMany: jest.fn(),
        },
        transaction: {
            create: jest.fn(),
            findUnique: jest.fn(),
        },
        transactionItem: { createMany: jest.fn() },
    };

    beforeEach(() => {
        tx.transaction.create.mockClear();
        tx.branchInventoryItem.updateMany.mockClear();
        jest.mocked(TransactionPricingService.priceItems).mockResolvedValue(priced);
        tx.branchInventoryItem.findFirst.mockImplementation(async () => ({ id: 7, product: { productName: "Test product" } }));
        tx.branchInventoryItem.updateMany.mockImplementation(async () => ({ count: 1 }));
        tx.transaction.create.mockResolvedValue({ id: 12 });
        tx.transactionItem.createMany.mockResolvedValue({ count: 1 });
        tx.transaction.findUnique.mockResolvedValue({ id: 12 });

        jest.spyOn(prismaMock, "$transaction").mockImplementation(async (callback: any) => callback(tx));
    });

    it("decreases branch stock in the same transaction as the sale", async () => {
        await TransactionService.createTransaction(requestor, {
            paymentMethod: "CASH",
            discount: 0,
            items: [{ productId: 42, quantity: 2 }],
        });

        expect(tx.branchInventoryItem.updateMany).toHaveBeenCalledWith({
            where: { id: 7, quantity: { gte: 2 } },
            data: { quantity: { decrement: 2 } },
        });
        expect(tx.transaction.create).toHaveBeenCalledTimes(1);
    });

    it("rejects insufficient stock without creating a transaction", async () => {
        tx.branchInventoryItem.updateMany.mockImplementation(async () => ({ count: 0 }));

        await expect(
            TransactionService.createTransaction(requestor, {
                paymentMethod: "CASH",
                discount: 0,
                items: [{ productId: 42, quantity: 2 }],
            })
        ).rejects.toMatchObject({ status: 409, message: "Not enough stock for Test product." });

        expect(tx.transaction.create).not.toHaveBeenCalled();
    });
});