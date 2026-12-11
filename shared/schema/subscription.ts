// General Imports
import { zfd } from "zod-form-data";
import z from "zod";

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
    expiresAt: Date;
    isActive?: boolean;
    isDisabled: boolean;
};

// A business together with its latest subscription and whether that subscription is currently active.
// Returned by the SUPER ADMIN subscriptions listing endpoint.
export type BusinessSubscriptionListEntry = {
    business: { id: number; name: string; location: string };
    subscription: BusinessSubscriptionEntry | null;
    isActive: boolean;
};