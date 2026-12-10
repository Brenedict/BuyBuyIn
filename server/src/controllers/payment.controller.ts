import type { Request, Response } from "express";
import { RoleType, TransactionStatusType } from "@buybuyin/shared/prisma/enums";
import type { User } from "@buybuyin/shared/prisma/browser";
import { GatewayPaymentCreateSchema, type GatewayPaymentCreateType } from "@buybuyin/shared/schema/transaction";
import { jwtAccessAuth } from "../middlewares/passport.middleware";
import { requireAccessLevel } from "../middlewares/authorized.middleware";
import { validateSchema } from "../middlewares/zod.middleware";
import XenditPaymentService from "../service/xenditPayment.service";

export default {
    createCheckout: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        validateSchema("body", GatewayPaymentCreateSchema),
        async (req: Request, res: Response) => {
            const checkout = await XenditPaymentService.createCheckout(
                req.user as User,
                req.body as GatewayPaymentCreateType
            );
            return res.status(201).json(checkout);
        },
    ],

    getStatus: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        async (req: Request, res: Response) => {
            const transactionId = Number(req.params.transactionId);
            if (!Number.isInteger(transactionId) || transactionId <= 0) {
                return res.status(404).json({ error: "Payment transaction not found." });
            }

            const payment = await XenditPaymentService.getPaymentStatus(req.user as User, transactionId);
            return res.json({ ...payment, isComplete: payment.status === TransactionStatusType.COMPLETE });
        },
    ],

    webhook: async (req: Request, res: Response) => {
        await XenditPaymentService.handleCallback(req.header("x-callback-token"), req.body);
        return res.status(200).json({ received: true });
    },
};