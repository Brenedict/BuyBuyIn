import { describe, expect, it } from "@jest/globals";
import { RoleType } from "@buybuyin/shared/prisma/enums";
import TransactionService from "../../src/service/transaction.service";

describe("transaction payment guard", () => {
    it.each(["ECASH", "CARD"] as const)("rejects direct %s transaction completion", async (paymentMethod) => {
        await expect(
            TransactionService.createTransaction(
                { id: 1, role: RoleType.CASHIER, businessId: 1, branchId: 1 },
                {
                    paymentMethod,
                    discount: 0,
                    items: [{ productId: 1, quantity: 1, currentPrice: 1, isBundle: false }],
                }
            )
        ).rejects.toMatchObject({
            status: 400,
            message: "E-cash and card payments must use gateway checkout.",
        });
    });
});