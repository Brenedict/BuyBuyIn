// ==============================================================
// Description: Client-side API for the business subscription workflow.
// (1) Lists plans and business subscriptions (SUPER ADMIN page).
// (2) Subscribes a business to a plan and renews an existing subscription.
// ==============================================================

// General Imports
import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";

// BuyBuyin Shared Imports
import {
    SubscriptionSubscribeSchema,
    SubscriptionRenewSchema,
    BusinessSubscriptionStatusSchema,
    SubscriptionPlanCreateSchema,
    SubscriptionPlanUpdateSchema,
    type BusinessSubscriptionEntry,
    type BusinessSubscriptionListEntry,
    type SubscriptionPlanEntry,
} from "@buybuyin/shared/schema/subscription";

// Routes
import { ROUTES } from "../routes/Routes";

// API Services
import { apiJson, ensureOk, ensureOkOrRedirect, handleErrRedirect, redirectWithQuery, validateForm } from "./actionService";

export type SubscriptionAddPageData = {
    businesses: { id: number; name: string; location: string }[];
    plans: SubscriptionPlanEntry[];
};

// GET: Fetches every subscription plan (SUPER ADMIN Plans page).
export const getPlansPage = async (args: LoaderFunctionArgs): Promise<SubscriptionPlanEntry[]> => {
    try {
        const res = await apiJson("/subscription/plans", { method: "GET" });

        await ensureOk(res, "Failed to retrieve subscription plans");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, args.request, ROUTES.SUPER_ADMIN.plans);
    }
};

// GET: Fetches a single subscription plan for the edit/delete popups.
export const getPlan = async ({ params, request }: LoaderFunctionArgs): Promise<SubscriptionPlanEntry | null> => {
    try {
        const planId = Number(params.id);
        if (!Number.isInteger(planId) || planId <= 0) throw redirect(ROUTES.SUPER_ADMIN.plans);

        const res = await apiJson(`/subscription/plans/${planId}`, { method: "GET" });

        await ensureOk(res, "Failed to retrieve subscription plan");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.plans);
    }
};

// POST: Creates a subscription plan (SUPER ADMIN).
export const createPlan = async ({ request }: ActionFunctionArgs) => {
    try {
        const formData = await request.formData();
        const payload = validateForm(formData, SubscriptionPlanCreateSchema, "Invalid subscription plan data");

        const res = await apiJson("/subscription/plans", { method: "POST", body: JSON.stringify(payload) });

        await ensureOkOrRedirect(res, "Failed to create subscription plan", request, ROUTES.SUPER_ADMIN.plans);

        return redirectWithQuery(request, ROUTES.SUPER_ADMIN.plans, "NOTIF=Subscription plan created successfully");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.plans);
    }
};

// PATCH: Updates a subscription plan (SUPER ADMIN).
export const updatePlan = async ({ params, request }: ActionFunctionArgs) => {
    try {
        const planId = Number(params.id);
        if (!Number.isInteger(planId) || planId <= 0) throw redirect(ROUTES.SUPER_ADMIN.plans);

        const formData = await request.formData();
        const payload = validateForm(formData, SubscriptionPlanUpdateSchema, "Invalid subscription plan data");

        const res = await apiJson(`/subscription/plans/${planId}`, { method: "PATCH", body: JSON.stringify(payload) });

        await ensureOkOrRedirect(res, "Failed to update subscription plan", request, ROUTES.SUPER_ADMIN.plans);

        return redirectWithQuery(request, ROUTES.SUPER_ADMIN.plans, "NOTIF=Subscription plan updated successfully");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.plans);
    }
};

// DELETE: Deletes a subscription plan (SUPER ADMIN).
export const deletePlan = async ({ params, request }: ActionFunctionArgs) => {
    try {
        const planId = Number(params.id);
        if (!Number.isInteger(planId) || planId <= 0) throw redirect(ROUTES.SUPER_ADMIN.plans);

        const res = await apiJson(`/subscription/plans/${planId}`, { method: "DELETE" });

        await ensureOkOrRedirect(res, "Failed to delete subscription plan", request, ROUTES.SUPER_ADMIN.plans);

        return redirectWithQuery(request, ROUTES.SUPER_ADMIN.plans, "NOTIF=Subscription plan deleted successfully");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.plans);
    }
};

// GET: Fetches every business with its current subscription status (SUPER ADMIN subscriptions page).
export const getSubscriptionBusinesses = async ({
    request,
}: LoaderFunctionArgs): Promise<BusinessSubscriptionListEntry[]> => {
    try {
        const res = await apiJson("/subscription/businesses", { method: "GET" });

        await ensureOk(res, "Failed to retrieve business subscriptions");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.subscriptions);
    }
};

// GET: Fetches the data needed by the Add Subscription popup (businesses + plans).
export const getSubscriptionAddPage = async (args: LoaderFunctionArgs): Promise<SubscriptionAddPageData> => {
    try {
        const [businessesRes, plansRes] = await Promise.all([
            apiJson("/subscription/businesses", { method: "GET" }),
            apiJson("/subscription/plans", { method: "GET" }),
        ]);

        await ensureOk(businessesRes, "Failed to retrieve businesses");
        await ensureOk(plansRes, "Failed to retrieve plans");

        const businesses = (await businessesRes.json()) as BusinessSubscriptionListEntry[];
        const plans = (await plansRes.json()) as SubscriptionPlanEntry[];

        return {
            businesses: businesses.map((entry) => entry.business),
            plans,
        };
    } catch (err) {
        throw handleErrRedirect(err, args.request, ROUTES.SUPER_ADMIN.subscriptions);
    }
};

// GET: Fetches a single business's latest subscription (active or expired) for the renew popup.
export const getBusinessSubscription = async ({
    params,
    request,
}: LoaderFunctionArgs): Promise<BusinessSubscriptionEntry | null> => {
    try {
        const businessId = Number(params.id);
        if (!Number.isInteger(businessId) || businessId <= 0) throw redirect(ROUTES.SUPER_ADMIN.subscriptions);

        const res = await apiJson(`/subscription/business/${businessId}/latest`, { method: "GET" });

        await ensureOk(res, "Failed to retrieve subscription");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.subscriptions);
    }
};

// POST: Subscribes a business to a selected plan (SUPER ADMIN).
export const subscribeBusiness = async ({ request }: ActionFunctionArgs) => {
    try {
        const formData = await request.formData();
        const payload = validateForm(formData, SubscriptionSubscribeSchema, "Invalid subscription data");

        const res = await apiJson("/subscription/subscribe", { method: "POST", body: JSON.stringify(payload) });

        await ensureOkOrRedirect(res, "Failed to subscribe business", request, ROUTES.SUPER_ADMIN.subscriptions);

        return redirectWithQuery(request, ROUTES.SUPER_ADMIN.subscriptions, "NOTIF=Business subscribed successfully");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.subscriptions);
    }
};

// POST: Renews a business's subscription for another period (SUPER ADMIN).
export const renewBusiness = async ({ params, request }: ActionFunctionArgs) => {
    try {
        const businessId = Number(params.id);
        if (!Number.isInteger(businessId) || businessId <= 0) throw redirect(ROUTES.SUPER_ADMIN.subscriptions);

        const formData = await request.formData();
        formData.set("businessId", String(businessId));
        const payload = validateForm(formData, SubscriptionRenewSchema, "Invalid subscription data");

        const res = await apiJson("/subscription/renew", { method: "POST", body: JSON.stringify(payload) });

        await ensureOkOrRedirect(res, "Failed to renew subscription", request, ROUTES.SUPER_ADMIN.subscriptions);

        return redirectWithQuery(request, ROUTES.SUPER_ADMIN.subscriptions, "NOTIF=Subscription renewed successfully");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.subscriptions);
    }
};
// PATCH: Disables or re-enables a business's latest subscription (SUPER ADMIN).
export const setBusinessSubscriptionStatus = async ({ params, request }: ActionFunctionArgs) => {
    try {
        const businessId = Number(params.id);
        if (!Number.isInteger(businessId) || businessId <= 0) throw redirect(ROUTES.SUPER_ADMIN.subscriptions);

        const formData = await request.formData();
        const payload = validateForm(formData, BusinessSubscriptionStatusSchema, "Invalid subscription action");

        const res = await apiJson(`/subscription/business/${businessId}/status`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });

        await ensureOkOrRedirect(res, "Failed to update subscription status", request, ROUTES.SUPER_ADMIN.subscriptions);

        const message = payload.action === "disable" ? "Subscription disabled" : "Subscription enabled";
        return redirectWithQuery(request, ROUTES.SUPER_ADMIN.subscriptions, `NOTIF=${message}`);
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.SUPER_ADMIN.subscriptions);
    }
};
