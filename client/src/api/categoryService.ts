// General Imports
import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";

// BuyBuyIn Shared Imports
import {
    CategoryFormCreateSchema,
    CategoryFormUpdateSchema,
    type CategoryEntry,
    type CategoryListResponse,
} from "@buybuyin/shared/schema/category";

// API Services
import {
    apiJson,
    buildQueryString,
    ensureOk,
    ensureOkOrRedirect,
    extractQueryToObject,
    handleErrRedirect,
    redirectWithQuery,
    validateForm,
} from "./actionService";

// Routes & Utils
import { ROUTES } from "../routes/Routes";

const parseCategoryId = (id?: string) => {
    const categoryId = Number(id);

    return Number.isInteger(categoryId) && categoryId > 0 ? categoryId : null;
};

// GET: Fetches the category listing (Table paginates client-side)
export const getCategoryList = async ({ request }: LoaderFunctionArgs): Promise<CategoryListResponse> => {
    try {
        const { query } = extractQueryToObject(request);
        const queryString = buildQueryString({ ...query, limit: "100" });

        // Main Fetch Request
        const res = await apiJson(`/category${queryString ? `?${queryString}` : ""}`, { method: "GET" });

        await ensureOk(res, "Failed to retrieve categories");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// GET: Fetches a single category
export const getCategory = async ({ params, request }: LoaderFunctionArgs): Promise<CategoryEntry | null> => {
    try {
        const categoryId = parseCategoryId(params.id);

        if (categoryId === null) {
            throw redirect(ROUTES.HQ_ADMIN.catalogue);
        }

        // Main Fetch Request
        const res = await apiJson(`/category/${categoryId}`, { method: "GET" });

        if (res.status === 404) {
            return null;
        }

        await ensureOk(res, "Failed to retrieve category");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// POST: Creates a category
export const createCategory = async ({ request }: ActionFunctionArgs) => {
    try {
        const formData = await request.formData();

        // ZOD Schema Checking
        const category = validateForm(formData, CategoryFormCreateSchema, "Invalid category data");

        // Main Fetch Request
        const res = await apiJson("/category", { method: "POST", body: JSON.stringify(category) });

        await ensureOkOrRedirect(res, "Failed to create category", request, ROUTES.HQ_ADMIN.catalogue);

        return redirectWithQuery(request, ROUTES.HQ_ADMIN.catalogue, "NOTIF=Category successfully added");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// PATCH: Updates a category
export const updateCategory = async ({ params, request }: ActionFunctionArgs) => {
    try {
        const categoryId = parseCategoryId(params.id);

        if (categoryId === null) {
            throw redirect(ROUTES.HQ_ADMIN.catalogue);
        }

        const formData = await request.formData();

        // ZOD Schema Checking
        const category = validateForm(formData, CategoryFormUpdateSchema, "Invalid category data");

        // Main Fetch Request
        const res = await apiJson(`/category/${categoryId}`, { method: "PATCH", body: JSON.stringify(category) });

        await ensureOkOrRedirect(res, "Failed to update category", request, ROUTES.HQ_ADMIN.catalogue);

        return redirectWithQuery(request, ROUTES.HQ_ADMIN.catalogue, "NOTIF=Changes saved");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// DELETE: Removes a category
export const deleteCategory = async ({ params, request }: ActionFunctionArgs) => {
    try {
        const categoryId = parseCategoryId(params.id);

        if (categoryId === null) {
            throw redirect(ROUTES.HQ_ADMIN.catalogue);
        }

        // Main Fetch Request
        const res = await apiJson(`/category/${categoryId}`, { method: "DELETE" });

        await ensureOkOrRedirect(res, "Failed to delete category", request, ROUTES.HQ_ADMIN.catalogue);

        return redirectWithQuery(request, ROUTES.HQ_ADMIN.catalogue, "NOTIF=Successfully deleted");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};
