import { timingSafeEqual } from "node:crypto";
import type { User } from "@buybuyin/shared/prisma/browser";
import type { GatewayPaymentCreateType } from "@buybuyin/shared/schema/transaction";
import env from "../config/env.config";
import prisma from "../config/prisma.config";
import TransactionService from "./transaction.service";
import { HttpError } from "../utils/error.util";

type Requestor = Pick<User, "id" | "role" | "businessId" | "branchId">;

type XenditInvoice = {
    id: string;
    invoice_url: string;
};

type XenditCallback = {
    id?: string;
    external_id?: string;
    status?: string;
    currency?: string;
    paid_amount?: number;
    amount?: number;
};

const INVOICE_API_URL = "https://api.xendit.co/v2/invoices";

const checkoutReturnUrl = (transactionId: number, paymentMethod: "ECASH" | "CARD") => {
    const methodPath = paymentMethod === "ECASH" ? "ecash" : "card";
    return `${env.FRONTEND_URL.replace(/\/$/, "")}/cashier/point-of-sale/payment/${methodPath}?paymentTransactionId=${transactionId}`;
};

const callbackTokenMatches = (receivedToken: string | undefined): boolean => {
    const expected = env.XENDIT_CALLBACK_TOKEN;
    if (!expected || !receivedToken) return false;

    const expectedBuffer = Buffer.from(expected);
    const receivedBuffer = Buffer.from(receivedToken);
    return expectedBuffer.length === receivedBuffer.length && timingSafeEqual(expectedBuffer, receivedBuffer);
};

export default {
    async createCheckout(requestor: Requestor, input: GatewayPaymentCreateType) {
        if (!env.XENDIT_SECRET_KEY) {
            throw new HttpError(503, "Xendit checkout is not configured.");
        }

        const transaction = await TransactionService.createPendingPaymentTransaction(requestor, input);
        const returnUrl = checkoutReturnUrl(transaction.id, input.paymentMethod);
        const paymentMethods = input.paymentMethod === "ECASH" ? ["GCASH", "PAYMAYA"] : ["CREDIT_CARD"];

        try {
            const response = await fetch(INVOICE_API_URL, {
                method: "POST",
                headers: {
                    Authorization: `Basic ${Buffer.from(`${env.XENDIT_SECRET_KEY}:`).toString("base64")}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    external_id: String(transaction.id),
                    amount: transaction.totalPrice,
                    currency: "PHP",
                    description: `BuyBuyIn transaction ${transaction.id}`,
                    payment_methods: paymentMethods,
                    success_redirect_url: returnUrl,
                    failure_redirect_url: returnUrl,
                }),
            });

            if (!response.ok) {
                throw new Error("Xendit could not create the checkout.");
            }

            const invoice = (await response.json()) as XenditInvoice;
            if (!invoice.id || !invoice.invoice_url) {
                throw new Error("Xendit returned an incomplete checkout response.");
            }

            await prisma.transaction.update({
                where: { id: transaction.id },
                data: { xenditInvoiceId: invoice.id, xenditInvoiceUrl: invoice.invoice_url },
            });

            return {
                transactionId: transaction.id,
                checkoutUrl: invoice.invoice_url,
                totalPrice: transaction.totalPrice,
            };
        } catch (error) {
            await prisma.transaction.update({
                where: { id: transaction.id },
                data: { status: "VOID" },
            });
            throw new HttpError(502, error instanceof Error ? error.message : "Unable to create Xendit checkout.");
        }
    },

    async getPaymentStatus(requestor: Requestor, transactionId: number) {
        const branchId = TransactionService.resolveBranchId(requestor);
        const transaction = await prisma.transaction.findFirst({
            where: { id: transactionId, branchId },
            select: { id: true, status: true, totalPrice: true },
        });

        if (!transaction) throw new HttpError(404, "Payment transaction not found.");
        return transaction;
    },

    async handleCallback(receivedToken: string | undefined, callback: XenditCallback) {
        if (!callbackTokenMatches(receivedToken)) {
            throw new HttpError(401, "Invalid Xendit callback token.");
        }

        const transactionId = Number(callback.external_id);
        if (!Number.isInteger(transactionId) || transactionId <= 0) {
            throw new HttpError(400, "Invalid Xendit transaction reference.");
        }

        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            select: { id: true, status: true, totalPrice: true, xenditInvoiceId: true },
        });

        if (!transaction) throw new HttpError(404, "Payment transaction not found.");
        if (transaction.xenditInvoiceId && callback.id !== transaction.xenditInvoiceId) {
            throw new HttpError(400, "Xendit invoice reference does not match.");
        }

        if (callback.status === "PAID" || callback.status === "SETTLED") {
            const paidAmount = callback.paid_amount ?? callback.amount;
            if (
                callback.currency !== "PHP" ||
                typeof paidAmount !== "number" ||
                Math.round(paidAmount * 100) !== Math.round(transaction.totalPrice * 100)
            ) {
                throw new HttpError(400, "Xendit payment amount or currency does not match.");
            }

            if (transaction.status === "PENDING") {
                await prisma.transaction.update({ where: { id: transaction.id }, data: { status: "COMPLETE" } });
            }
        } else if ((callback.status === "EXPIRED" || callback.status === "FAILED") && transaction.status === "PENDING") {
            await prisma.transaction.update({ where: { id: transaction.id }, data: { status: "VOID" } });
        }
    },
};