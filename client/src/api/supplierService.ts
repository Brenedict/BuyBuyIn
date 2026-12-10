// General Imports
import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";

// BuyBuyIn Shared Imports
import {
    SupplierFormCreateSchema,
    SupplierFormUpdateSchema,
    type SupplierEntry,
    type SupplierListResponse,
} from "@buybuyin/shared/schema/supplier";
import type { CatalogueListResponse } from "@buybuyin/shared/schema/product";
import type { CategoryEntry } from "@buybuyin/shared/schema/category";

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
import { getCatalogue } from "./productService";
import { getCategoryList } from "./categoryService";

// Routes & Utils
import { ROUTES } from "../routes/Routes";

export type CataloguePageData = CatalogueListResponse & {
    suppliers: SupplierEntry[];
    categories: CategoryEntry[];
};

const parseSupplierId = (id?: string) => {
    const supplierId = Number(id);

    return Number.isInteger(supplierId) && supplierId > 0 ? supplierId : null;
};

// GET: Fetches the supplier listing (Table paginates client-side)
export const getSupplierList = async ({ request }: LoaderFunctionArgs): Promise<SupplierListResponse> => {
    try {
        const { query } = extractQueryToObject(request);
        const queryString = buildQueryString({ ...query, limit: "100" });

        // Main Fetch Request
        const res = await apiJson(`/supplier${queryString ? `?${queryString}` : ""}`, { method: "GET" });

        await ensureOk(res, "Failed to retrieve suppliers");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// GET: Fetches the catalogue page data (products + suppliers + categories)
export const getCataloguePage = async (args: LoaderFunctionArgs): Promise<CataloguePageData> => {
    try {
        // Main Fetch Requests
        const [catalogue, supplierList, categoryList] = await Promise.all([
            getCatalogue(args),
            getSupplierList(args),
            getCategoryList(args),
        ]);

        return { ...catalogue, suppliers: supplierList.suppliers, categories: categoryList.categories };
    } catch (err) {
        throw handleErrRedirect(err, args.request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// GET: Fetches a single supplier
export const getSupplier = async ({ params, request }: LoaderFunctionArgs): Promise<SupplierEntry | null> => {
    try {
        const supplierId = parseSupplierId(params.id);

        if (supplierId === null) {
            throw redirect(ROUTES.HQ_ADMIN.catalogue);
        }

        // Main Fetch Request
        const res = await apiJson(`/supplier/${supplierId}`, { method: "GET" });

        if (res.status === 404) {
            return null;
        }

        await ensureOk(res, "Failed to retrieve supplier");

        return res.json();
    } catch (err) {
        throw handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// POST: Creates a supplier
export const createSupplier = async ({ request }: ActionFunctionArgs) => {
    try {
        const formData = await request.formData();

        // ZOD Schema Checking
        const supplier = validateForm(formData, SupplierFormCreateSchema, "Invalid supplier data");

        // Main Fetch Request
        const res = await apiJson("/supplier", { method: "POST", body: JSON.stringify(supplier) });

        await ensureOkOrRedirect(res, "Failed to create supplier", request, ROUTES.HQ_ADMIN.catalogue);

        return redirectWithQuery(request, ROUTES.HQ_ADMIN.catalogue, "NOTIF=Supplier successfully added");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// PATCH: Updates a supplier
export const updateSupplier = async ({ params, request }: ActionFunctionArgs) => {
    try {
        const supplierId = parseSupplierId(params.id);

        if (supplierId === null) {
            throw redirect(ROUTES.HQ_ADMIN.catalogue);
        }

        const formData = await request.formData();

        // ZOD Schema Checking
        const supplier = validateForm(formData, SupplierFormUpdateSchema, "Invalid supplier data");

        // Main Fetch Request
        const res = await apiJson(`/supplier/${supplierId}`, { method: "PATCH", body: JSON.stringify(supplier) });

        await ensureOkOrRedirect(res, "Failed to update supplier", request, ROUTES.HQ_ADMIN.catalogue);

        return redirectWithQuery(request, ROUTES.HQ_ADMIN.catalogue, "NOTIF=Changes saved");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};

// DELETE: Removes a supplier
export const deleteSupplier = async ({ params, request }: ActionFunctionArgs) => {
    try {
        const supplierId = parseSupplierId(params.id);

        if (supplierId === null) {
            throw redirect(ROUTES.HQ_ADMIN.catalogue);
        }

        // Main Fetch Request
        const res = await apiJson(`/supplier/${supplierId}`, { method: "DELETE" });

        await ensureOkOrRedirect(res, "Failed to delete supplier", request, ROUTES.HQ_ADMIN.catalogue);

        return redirectWithQuery(request, ROUTES.HQ_ADMIN.catalogue, "NOTIF=Successfully deleted");
    } catch (err) {
        return handleErrRedirect(err, request, ROUTES.HQ_ADMIN.catalogue);
    }
};
