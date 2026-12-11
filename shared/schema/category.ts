// General Imports
import { z } from "zod";
import { zfd } from "zod-form-data";
import { queryNumberWithFallback } from "./preprocess";

// ----------------------------- QUERY SCHEMAS ---------------------------------------------

export const CategoryQuerySchema = z.object({
    search: z.preprocess((value) => (value === "" || value === null ? undefined : value), z.string().trim().optional()),
    page: queryNumberWithFallback(z.number().int().min(1), 1),
    limit: queryNumberWithFallback(z.number().int().min(1).max(1000), 10),
});

// ----------------------------- FORM SCHEMAS ----------------------------------------------

export const CategoryFormCreateSchema = zfd.formData(
    z.object({
        categoryName: zfd.text(z.string().trim().min(1).max(256)),
    })
);

export const CategoryFormUpdateSchema = zfd.formData(
    z.object({
        categoryName: zfd.text(z.string().trim().min(1).max(256)).optional(),
    })
);

// ----------------------------- TYPES -----------------------------------------------------

export type CategoryQueryType = z.infer<typeof CategoryQuerySchema>;
export type CategoryFormCreateType = z.infer<typeof CategoryFormCreateSchema>;
export type CategoryFormUpdateType = z.infer<typeof CategoryFormUpdateSchema>;

// ----------------------------- RESPONSE TYPES --------------------------------------------

export type CategoryEntry = {
    id: number;
    categoryName: string;
    productCount?: number;
};

export type CategoryListResponse = {
    categories: CategoryEntry[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
};
