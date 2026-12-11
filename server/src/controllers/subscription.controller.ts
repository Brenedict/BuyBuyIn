// General Imports
import type { Request, Response } from "express";
import apicache from "apicache";

// BuyBuyin Shared Imports
import { RoleType, type User } from "@buybuyin/shared/prisma/client";
import {
    SubscriptionSubscribeSchema,
    type SubscriptionSubscribeSchemaType,
    SubscriptionRenewSchema,
    type SubscriptionRenewSchemaType,
    BusinessSubscriptionStatusSchema,
    type BusinessSubscriptionStatusSchemaType,
    SubscriptionPlanCreateSchema,
    type SubscriptionPlanCreateSchemaType,
    SubscriptionChangePlanSchema,
    type SubscriptionChangePlanSchemaType,
    SubscriptionAutoRenewSchema,
    type SubscriptionAutoRenewSchemaType,
    PaymentMethodUpsertSchema,
    type PaymentMethodUpsertSchemaType,
} from "@buybuyin/shared/schema/subscription";

// Middlewares
import { requireAccessLevel } from "../middlewares/authorized.middleware";
import { validateSchema } from "../middlewares/zod.middleware";
import { jwtAccessAuth } from "../middlewares/passport.middleware";

// Services
import SubscriptionService from "../service/subscription.service";
import { HttpError } from "../utils/error.util";

const cachePlans = apicache.middleware("5 minutes");

// Parses a route param into a positive integer, throwing 404 otherwise.
const parsePlanId = (raw: string | string[] | undefined): number => {
    if (typeof raw !== "string") throw new HttpError(404, "Subscription plan not found");

    const id = Number(raw);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Subscription plan not found");

    return id;
};

export default {
    // Lists all subscription plans (SUPER ADMIN + HQ ADMIN).
    plansGet: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        cachePlans,
        async (_req: Request, res: Response) => {
            return res.json(await SubscriptionService.getPlans());
        },
    ],

    // Fetches a single subscription plan. SUPER ADMIN only.
    planGet: [
        jwtAccessAuth,
        requireAccessLevel("SUPERADMIN", "exclusive"),
        cachePlans,
        async (req: Request, res: Response) => {
            const planId = parsePlanId(req.params.id);
            const plan = await SubscriptionService.getPlanById(planId);
            if (!plan) return res.status(404).json({ message: "Subscription plan not found" });
            return res.json(plan);
        },
    ],

    // Creates a subscription plan. SUPER ADMIN only.
    planPost: [
        jwtAccessAuth,
        requireAccessLevel("SUPERADMIN", "exclusive"),
        validateSchema("body", SubscriptionPlanCreateSchema),
        async (req: Request, res: Response) => {
            const payload = req.body as SubscriptionPlanCreateSchemaType;
            await SubscriptionService.createPlan(payload);
            return res.status(201).json({ message: "Subscription plan created" });
        },
    ],

    // Updates a subscription plan. SUPER ADMIN only.
    planPatch: [
        jwtAccessAuth,
        requireAccessLevel("SUPERADMIN", "exclusive"),
        validateSchema("body", SubscriptionPlanCreateSchema),
        async (req: Request, res: Response) => {
            const planId = parsePlanId(req.params.id);
            const payload = req.body as SubscriptionPlanCreateSchemaType;
            await SubscriptionService.updatePlan(planId, payload);
            return res.json({ message: "Subscription plan updated" });
        },
    ],

    // Deletes a subscription plan. SUPER ADMIN only.
    planDelete: [
        jwtAccessAuth,
        requireAccessLevel("SUPERADMIN", "exclusive"),
        async (req: Request, res: Response) => {
            const planId = parsePlanId(req.params.id);
            await SubscriptionService.deletePlan(planId);
            return res.json({ message: "Subscription plan deleted" });
        },
    ],

    // Lists every business with its current subscription status. SUPER ADMIN only.
    businessSubscriptionsGet: [
        jwtAccessAuth,
        requireAccessLevel("SUPERADMIN", "exclusive"),
        async (_req: Request, res: Response) => {
            const rows = await SubscriptionService.listBusinessSubscriptions();
            return res.json(rows);
        },
    ],

    // Fetches a business's latest subscription row (active or expired) so it can be renewed.
    // SUPER ADMIN, or HQ ADMIN for own business.
    businessLatestSubscriptionGet: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        async (req: Request, res: Response) => {
            const requestor = req.user as User;
            const businessId = Number(req.params.businessId);

            if (!Number.isInteger(businessId) || businessId <= 0) {
                return res.status(400).json({ message: "Invalid business id" });
            }

            if (requestor.role === RoleType.HQADMIN) {
                SubscriptionService.assertSameBusiness(businessId, requestor.businessId);
            }

            const subscription = await SubscriptionService.getLatestSubscriptionForBusiness(businessId);
            return res.json(subscription);
        },
    ],

    // Fetches a business's current (active) subscription (SUPER ADMIN, or HQ ADMIN for own business).
    businessSubscriptionGet: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        async (req: Request, res: Response) => {
            const requestor = req.user as User;
            const businessId = Number(req.params.businessId);

            if (!Number.isInteger(businessId) || businessId <= 0) {
                return res.status(400).json({ message: "Invalid business id" });
            }

            if (requestor.role === RoleType.HQADMIN) {
                SubscriptionService.assertSameBusiness(businessId, requestor.businessId);
            }

            const subscription = await SubscriptionService.getActiveSubscriptionForBusiness(businessId);
            return res.json(subscription);
        },
    ],

    // Disables or re-enables a business's latest subscription. SUPER ADMIN only.
    businessSubscriptionStatusPatch: [
        jwtAccessAuth,
        requireAccessLevel("SUPERADMIN", "exclusive"),
        validateSchema("body", BusinessSubscriptionStatusSchema),
        async (req: Request, res: Response) => {
            const businessId = Number(req.params.businessId);

            if (!Number.isInteger(businessId) || businessId <= 0) {
                return res.status(400).json({ message: "Invalid business id" });
            }

            const payload = req.body as BusinessSubscriptionStatusSchemaType;
            await SubscriptionService.setBusinessSubscriptionDisabled(businessId, payload.action === "disable");

            return res.json({
                message: payload.action === "disable" ? "Subscription disabled" : "Subscription enabled",
            });
        },
    ],

    // Returns the HQ subscription page data for the logged-in HQ admin's own business.
    meGet: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        async (req: Request, res: Response) => {
            const requestor = req.user as User;
            if (!requestor.businessId) {
                return res.status(400).json({ message: "HQ admin is not attached to a business." });
            }

            const data = await SubscriptionService.getHQSubscriptionPageData(requestor.businessId);
            return res.json(data);
        },
    ],

    // Switches the logged-in HQ admin's business to a different plan immediately.
    changePlanPost: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        validateSchema("body", SubscriptionChangePlanSchema),
        async (req: Request, res: Response) => {
            const requestor = req.user as User;
            if (!requestor.businessId) {
                return res.status(400).json({ message: "HQ admin is not attached to a business." });
            }

            const payload = req.body as SubscriptionChangePlanSchemaType;
            await SubscriptionService.changePlan(
                requestor.businessId,
                payload.subscriptionId,
                payload.additionalBranches
            );

            return res.status(201).json({ message: "Subscription plan updated" });
        },
    ],

    // Toggles auto-renew for the logged-in HQ admin's business subscription.
    autoRenewPatch: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        validateSchema("body", SubscriptionAutoRenewSchema),
        async (req: Request, res: Response) => {
            const requestor = req.user as User;
            if (!requestor.businessId) {
                return res.status(400).json({ message: "HQ admin is not attached to a business." });
            }

            const payload = req.body as SubscriptionAutoRenewSchemaType;
            await SubscriptionService.setAutoRenew(requestor.businessId, payload.autoRenew);

            return res.json({
                message: payload.autoRenew ? "Auto-renew enabled" : "Auto-renew disabled",
            });
        },
    ],

    // Returns the stored payment method for the logged-in HQ admin's business.
    paymentMethodGet: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        async (req: Request, res: Response) => {
            const requestor = req.user as User;
            if (!requestor.businessId) {
                return res.status(400).json({ message: "HQ admin is not attached to a business." });
            }

            const paymentMethod = await SubscriptionService.getPaymentMethodForBusiness(requestor.businessId);
            return res.json(paymentMethod);
        },
    ],

    // Saves/updates the payment method for the logged-in HQ admin's business (stored only; no payment processing).
    paymentMethodPost: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        validateSchema("body", PaymentMethodUpsertSchema),
        async (req: Request, res: Response) => {
            const requestor = req.user as User;
            if (!requestor.businessId) {
                return res.status(400).json({ message: "HQ admin is not attached to a business." });
            }

            const payload = req.body as PaymentMethodUpsertSchemaType;
            await SubscriptionService.upsertPaymentMethod(requestor.businessId, payload);

            return res.status(201).json({ message: "Payment method saved" });
        },
    ],

    // Subscribes (or switches) a business's plan. SUPER ADMIN only.
    subscribePost: [
        jwtAccessAuth,
        requireAccessLevel("SUPERADMIN", "exclusive"),
        validateSchema("body", SubscriptionSubscribeSchema),
        async (req: Request, res: Response) => {
            const payload = req.body as SubscriptionSubscribeSchemaType;

            await SubscriptionService.subscribe(payload.businessId, payload.subscriptionId, payload.additionalBranches);

            return res.status(201).json({ message: "Business subscribed" });
        },
    ],

    // Renews a business's subscription for another period. SUPER ADMIN, or HQ ADMIN for own business.
    renewPost: [
        jwtAccessAuth,
        requireAccessLevel("HQADMIN", "minimum"),
        validateSchema("body", SubscriptionRenewSchema),
        async (req: Request, res: Response) => {
            const requestor = req.user as User;
            const payload = req.body as SubscriptionRenewSchemaType;

            let businessId = payload.businessId;
            if (requestor.role === RoleType.HQADMIN) {
                if (!requestor.businessId) {
                    return res.status(400).json({ message: "HQ admin is not attached to a business." });
                }
                businessId = requestor.businessId;
            }

            await SubscriptionService.renew(businessId, payload.additionalBranches);

            return res.status(201).json({ message: "Subscription renewed" });
        },
    ],
};
