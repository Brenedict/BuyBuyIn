// General Imports
import type { Request, Response } from "express";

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
} from "@buybuyin/shared/schema/subscription";

// Middlewares
import { requireAccessLevel } from "../middlewares/authorized.middleware";
import { validateSchema } from "../middlewares/zod.middleware";
import { jwtAccessAuth } from "../middlewares/passport.middleware";

// Services
import SubscriptionService from "../service/subscription.service";
import { HttpError } from "../utils/error.util";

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
        async (_req: Request, res: Response) => {
            return res.json(await SubscriptionService.getPlans());
        },
    ],

    // Fetches a single subscription plan. SUPER ADMIN only.
    planGet: [
        jwtAccessAuth,
        requireAccessLevel("SUPERADMIN", "exclusive"),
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