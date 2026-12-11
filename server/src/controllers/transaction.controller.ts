// General Imports
import type { Request, Response } from "express";

// BuyBuyin Shared Imports
import { RoleType } from "@buybuyin/shared/prisma/enums";
import type { User } from "@buybuyin/shared/prisma/browser";
import {
    TransactionFormCreateSchema,
    TransactionFormUpdateSchema,
    TransactionQuerySchema,
    TransactionSummaryQuerySchema,
    TransactionSyncBatchSchema,
    type TransactionFormCreateType,
    type TransactionFormUpdateType,
    type TransactionQueryType,
    type TransactionSummaryQueryType,
    type TransactionSyncBatchType,
} from "@buybuyin/shared/schema/transaction";

// Middlewares
import { jwtAccessAuth } from "../middlewares/passport.middleware";
import { requireAccessLevel } from "../middlewares/authorized.middleware";
import { validateSchema } from "../middlewares/zod.middleware";

// Services
import TransactionService from "../service/transaction.service";
import TransactionSummaryService from "../service/transactionSummary.service";

export default {
    getTransactions: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        validateSchema("query", TransactionQuerySchema),
        async (req: Request, res: Response) => {
            const query = req.query as unknown as TransactionQueryType;
            const catalogue = await TransactionService.getTransactions(req.user as User, query);

            return res.json(catalogue);
        },
    ],

    getSummary: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        validateSchema("query", TransactionSummaryQuerySchema),
        async (req: Request, res: Response) => {
            const query = req.query as unknown as TransactionSummaryQueryType;
            const summary = await TransactionSummaryService.getSummary(req.user as User, query);
            return res.json(summary);
        },
    ],

    getTransaction: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        async (req: Request, res: Response) => {
            const { transactionId } = req.params;

            if (isNaN(Number(transactionId))) return res.status(404).json({ error: "Transaction not found" });

            const transaction = await TransactionService.getTransaction(req.user as User, Number(transactionId));

            return res.json(transaction);
        },
    ],

    createTransaction: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        validateSchema("body", TransactionFormCreateSchema),
        async (req: Request, res: Response) => {
            const input = req.body as unknown as TransactionFormCreateType;
            const transaction = await TransactionService.createTransaction(req.user as User, input);

            return res.status(201).json({ transaction, message: "Transaction created" });
        },
    ],

    syncTransactions: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        validateSchema("body", TransactionSyncBatchSchema),
        async (req: Request, res: Response) => {
            const input = req.body as unknown as TransactionSyncBatchType;
            const result = await TransactionService.syncTransactions(req.user as User, input);

            return res.status(200).json(result);
        },
    ],

    updateTransaction: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.BRANCHMANAGER, "minimum"),
        validateSchema("body", TransactionFormUpdateSchema),
        async (req: Request, res: Response) => {
            const input = req.body as unknown as TransactionFormUpdateType;
            const transaction = await TransactionService.updateTransaction(
                req.user as User,
                Number(req.params.transactionId),
                input
            );

            return res.json({ transaction, message: "Transaction updated" });
        },
    ],

    deleteTransaction: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.BRANCHMANAGER, "minimum"),
        async (req: Request, res: Response) => {
            await TransactionService.deleteTransaction(req.user as User, Number(req.params.transactionId));

            return res.json({ message: "Transaction deleted" });
        },
    ],
};
