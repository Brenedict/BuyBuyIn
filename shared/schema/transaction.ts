// General Imports
import { z } from "zod";

// Local Imports
import { TransactionItemSchema } from "./transactionItem";

// ----------------------------- QUERY SCHEMAS --------------------------------------------

export const TransactionQuerySchema = z.object({
    status: z.enum(["PENDING", "VOID", "COMPLETE", "REFUNDED"]).optional(),
    paymentMethod: z.enum(["CASH", "ECASH", "CARD"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(1000).default(10),
});

const SummaryDateSchema = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
        const parsed = new Date(`${value}T00:00:00.000Z`);
        return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    }, "Date must be a valid calendar date");

export const TransactionSummaryQuerySchema = z
    .object({
        summaryBy: z.enum(["closing-shift", "day", "cashier"]).default("closing-shift"),
        from: SummaryDateSchema.optional(),
        to: SummaryDateSchema.optional(),
    })
    .refine(({ from, to }) => !from || !to || from <= to, {
        message: "Start date must be on or before end date",
        path: ["from"],
    });

// ----------------------------- CREATE SCHEMAS -------------------------------------------

export const TransactionFormCreateSchema = z.object({
    paymentMethod: z.enum(["CASH", "ECASH", "CARD"]),
    discount: z.number().min(0).default(0),
    items: z.array(TransactionItemSchema).min(1),
    /// Optional client-generated key for offline-to-online sync dedupe.
    idempotencyKey: z.string().min(1).max(128).optional(),
});

export const GatewayPaymentCreateSchema = TransactionFormCreateSchema.extend({
    paymentMethod: z.enum(["ECASH", "CARD"]),
});

export const TransactionFormUpdateSchema = z.object({
    paymentMethod: z.enum(["CASH", "ECASH", "CARD"]).optional(),
    discount: z.number().min(0).optional(),
    status: z.enum(["VOID", "COMPLETE", "REFUNDED"]).optional(),
    items: z.array(TransactionItemSchema).optional(),
});

// ----------------------------- SYNC SCHEMAS ---------------------------------------------

export const TransactionSyncItemSchema = z.object({
    idempotencyKey: z.string().min(1).max(128),
    // Accepted for client compatibility; server uses authenticated user scope.
    branchId: z.number().int().positive().optional(),
    userId: z.number().int().positive().optional(),
    totalPrice: z.number().nonnegative().optional(),
    dateofTransaction: z.coerce.date().optional(),
    paymentMethod: z.enum(["CASH", "ECASH", "CARD"]),
    status: z.enum(["PENDING", "VOID", "COMPLETE", "REFUNDED"]).optional(),
    discount: z.number().min(0).default(0),
    items: z.array(TransactionItemSchema).min(1),
});

export const TransactionSyncBatchSchema = z.object({
    transactions: z.array(TransactionSyncItemSchema).min(1).max(200),
});

// ----------------------------- TYPES -----------------------------------------------------

export type TransactionQueryType = z.infer<typeof TransactionQuerySchema>;
export type TransactionSummaryQueryType = z.infer<typeof TransactionSummaryQuerySchema>;
export type TransactionFormCreateType = z.infer<typeof TransactionFormCreateSchema>;
export type GatewayPaymentCreateType = z.infer<typeof GatewayPaymentCreateSchema>;
export type TransactionFormUpdateType = z.infer<typeof TransactionFormUpdateSchema>;
export type TransactionSyncItemType = z.infer<typeof TransactionSyncItemSchema>;
export type TransactionSyncBatchType = z.infer<typeof TransactionSyncBatchSchema>;
