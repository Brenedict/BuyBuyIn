// General Imports
import { zfd } from "zod-form-data";
import z from "zod";

const boolFormField = z.preprocess((value) => {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        if (["true", "on", "1"].includes(normalized)) return true;
        if (["false", "off", "0", ""].includes(normalized)) return false;
        return value;
    }
    if (value === undefined || value === null) return false;
    return Boolean(value);
}, z.boolean());

// Payload used by a SUPER ADMIN to subscribe (or switch the plan of) a business.
// The plan is selected by its DB id; `packageType` is auto-generated on the server.
export const SubscriptionSubscribeSchema = zfd.formData(
    z.object({
        businessId: zfd.numeric(z.number().int().min(1)),
        subscriptionId: zfd.numeric(z.number().int().min(1)),
        additionalBranches: zfd.numeric(z.number().int().min(0).default(0)),
    })
);

export type SubscriptionSubscribeSchemaType = z.infer<typeof SubscriptionSubscribeSchema>;

// Payload used to renew a business's existing subscription for another period.
// additionalBranches is optional and defaults to the value of the latest subscription.
export const SubscriptionRenewSchema = zfd.formData(
    z.object({
        businessId: zfd.numeric(z.number().int().min(1)),
        additionalBranches: zfd.numeric(z.number().int().min(0).optional()),
    })
);

export type SubscriptionRenewSchemaType = z.infer<typeof SubscriptionRenewSchema>;

// Payload used by an HQ ADMIN to switch their own business to a different plan.
// The business is resolved from the authenticated user on the server.
export const SubscriptionChangePlanSchema = zfd.formData(
    z.object({
        subscriptionId: zfd.numeric(z.number().int().min(1, { message: "A subscription plan is required" })),
        additionalBranches: zfd.numeric(z.number().int().min(0).optional()),
    })
);

export type SubscriptionChangePlanSchemaType = z.infer<typeof SubscriptionChangePlanSchema>;

// Payload used by an HQ ADMIN to toggle auto-renew for their own business subscription.
export const SubscriptionAutoRenewSchema = zfd.formData(
    z.object({
        autoRenew: boolFormField,
    })
);

export type SubscriptionAutoRenewSchemaType = z.infer<typeof SubscriptionAutoRenewSchema>;

// Payload used by a SUPER ADMIN to disable or re-enable a business's latest subscription.
// Disabled subscriptions keep their period data but stop granting POS access.
export const BusinessSubscriptionStatusSchema = zfd.formData(
    z.object({
        action: z.enum(["disable", "enable"], {
            message: "Invalid subscription action",
        }),
    })
);

export type BusinessSubscriptionStatusSchemaType = z.infer<typeof BusinessSubscriptionStatusSchema>;

// Payload used by an HQ ADMIN to save their own business payment method.
// Card number is used only to derive the last 4 digits; it is never stored. CVV is never accepted/stored.
export const PaymentMethodUpsertSchema = zfd.formData(
    z.object({
        cardHolderName: zfd.text(
            z.string().trim().min(1, { message: "Card holder name is required" }).max(256)
        ),
        cardNumber: zfd.text(
            z
                .string()
                .trim()
                .min(1, { message: "Card number is required" })
                .transform((value) => value.replace(/[\s-]/g, ""))
                .refine((value) => /^\d{12,19}$/.test(value), {
                    message: "Card number must be 12 to 19 digits",
                })
        ),
        expirationDate: zfd.text(
            z
                .string()
                .trim()
                .regex(/^(0[1-9]|1[0-2])\/([0-9]{2})$/, { message: "Expiration date must be in MM/YY format" })
        ),
        billingEmail: zfd.text(z.string().trim().email({ message: "Invalid billing email" }).max(256)),
        isDefault: boolFormField,
    })
);

export type PaymentMethodUpsertSchemaType = z.infer<typeof PaymentMethodUpsertSchema>;

// Payload used by a SUPER ADMIN to create a subscription plan.
export const SubscriptionPlanCreateSchema = zfd.formData(
    z.object({
        packageName: zfd.text(z.string().trim().min(1, { message: "Package name is required" }).max(256)),
        description: zfd.text(z.string().max(256).optional()),
        numberBranches: zfd.numeric(z.number().int().min(1, { message: "A plan must include at least 1 branch" })),
        baseCost: zfd.numeric(z.number().min(0, { message: "Base cost must be 0 or greater" })),
        additionalBranchCost: zfd.numeric(
            z.number().min(0, { message: "Additional branch cost must be 0 or greater" })
        ),
        duration: zfd.numeric(z.number().int().min(1, { message: "Duration must be at least 1 month" })),
        hqAdminAccountLimit: zfd.numeric(
            z.number().int().min(0, { message: "HQ admin limit must be 0 or greater" })
        ),
        branchManagerAccountLimit: zfd.numeric(
            z.number().int().min(0, { message: "Branch manager limit must be 0 or greater" })
        ),
        cashierAccountLimit: zfd.numeric(z.number().int().min(0, { message: "Cashier limit must be 0 or greater" })),
    })
);

export type SubscriptionPlanCreateSchemaType = z.infer<typeof SubscriptionPlanCreateSchema>;

// Payload used by a SUPER ADMIN to update a subscription plan.
export const SubscriptionPlanUpdateSchema = SubscriptionPlanCreateSchema;

export type SubscriptionPlanUpdateSchemaType = z.infer<typeof SubscriptionPlanUpdateSchema>;

// ----------------------------- RESPONSE TYPES --------------------------------------------

// A subscription plan as returned to the client.
export type SubscriptionPlanEntry = {
    id: number;
    packageType: string;
    packageName: string;
    description: string | null;
    numberBranches: number;
    baseCost: number;
    additionalBranchCost: number;
    duration: number;
    hqAdminAccountLimit: number;
    branchManagerAccountLimit: number;
    cashierAccountLimit: number;
    isBase: boolean;
};

// The active (or latest) subscription of a business, plus its resolved expiry date.
export type BusinessSubscriptionEntry = {
    id: number;
    dateApplied: Date;
    additionalBranches: number;
    totalCost: number;
    hqAdminLimit: number;
    branchManagerLimit: number;
    cashierLimit: number;
    packageType: string;
    packageName: string;
    duration: number;
    numberBranches: number;
    baseCost: number;
    additionalBranchCost: number;
    expiresAt: Date;
    isActive?: boolean;
    isDisabled: boolean;
    autoRenew: boolean;
};

// A business together with its latest subscription and whether that subscription is currently active.
// Returned by the SUPER ADMIN subscriptions listing endpoint.
export type BusinessSubscriptionListEntry = {
    business: { id: number; name: string; location: string };
    subscription: BusinessSubscriptionEntry | null;
    isActive: boolean;
};

// Stored payment method for a business (safe fields only; no CVV, no full card number).
export type BusinessPaymentMethodEntry = {
    id: number;
    cardHolderName: string;
    cardLast4: string;
    expirationDate: string;
    billingEmail: string;
    isDefault: boolean;
};

// HQ subscription details page payload (own business, resolved server-side).
export type HQSubscriptionPageData = {
    business: { id: number; name: string; location: string };
    subscription: BusinessSubscriptionEntry | null;
    plans: SubscriptionPlanEntry[];
    branchUsage: {
        usedBranches: number;
        allowedBranches: number;
    };
    branches: Array<{
        id: number;
        location: string;
        accountLimit: number;
        isActive: boolean;
    }>;
    paymentMethod: BusinessPaymentMethodEntry | null;
};