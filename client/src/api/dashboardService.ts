// General Imports
import type { LoaderFunctionArgs } from "react-router";

// BuyBuyIn Shared Imports
import type { BranchManagerDashboardResponse, HqAdminDashboardResponse } from "@buybuyin/shared/schema/dashboard";

// API Services
import { apiJson, buildQueryString, ensureOk, extractQueryToObject, handleErrRedirect } from "./actionService";

// Routes & Utils
import { ROUTES } from "../routes/Routes";

// GET: Fetches the branch manager dashboard data
export const getBranchManagerDashboard = async ({
    request,
}: LoaderFunctionArgs): Promise<BranchManagerDashboardResponse> => {
    try {
        const { query } = extractQueryToObject(request);
        const queryString = buildQueryString({ ...query });

        // Main Fetch Request
        const res = await apiJson(`/dashboard/branch-manager${queryString ? `?${queryString}` : ""}`, {
            method: "GET",
        });

        await ensureOk(res, "Failed to retrieve branch manager dashboard");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.BRANCH_MANAGER.dashboard);
    }
};

// GET: Fetches the HQ admin dashboard data
export const getHqAdminDashboard = async ({ request }: LoaderFunctionArgs): Promise<HqAdminDashboardResponse> => {
    try {
        const { query } = extractQueryToObject(request);
        const queryString = buildQueryString({ ...query });

        // Main Fetch Request
        const res = await apiJson(`/dashboard/hq-admin${queryString ? `?${queryString}` : ""}`, {
            method: "GET",
        });

        await ensureOk(res, "Failed to retrieve HQ admin dashboard");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.HQ_ADMIN.dashboard);
    }
};
