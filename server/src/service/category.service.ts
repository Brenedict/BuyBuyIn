// General Imports
import type { CategoryWhereInput } from "@buybuyin/shared/prisma/models";
import type { User } from "@buybuyin/shared/prisma/browser";
import type {
    CategoryEntry,
    CategoryFormCreateType,
    CategoryFormUpdateType,
    CategoryListResponse,
    CategoryQueryType,
} from "@buybuyin/shared/schema/category";

// Models
import CategoryModel from "../models/category.model";

// Utils
import { HttpError } from "../utils/error.util";

// ----------------------------- TYPES -----------------------------------------------------

type Requestor = Pick<User, "id" | "role" | "businessId">;

// ----------------------------- PRIVATE FUNCTIONS -----------------------------------------

const resolveBusinessId = (requestor: Requestor): number => {
    if (requestor.businessId === null) {
        throw new HttpError(403, "User is not attached to a business");
    }

    return requestor.businessId;
};

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export default {
    resolveBusinessId,

    async getCategories(requestor: Requestor, query: CategoryQueryType): Promise<CategoryListResponse> {
        const businessId = resolveBusinessId(requestor);
        const { search, page, limit } = query;

        const where: CategoryWhereInput = {
            businessId,
            ...(search && { categoryName: { contains: search, mode: "insensitive" } }),
        };

        const [categories, total] = await Promise.all([
            CategoryModel.getCategories({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { categoryName: "asc" },
            }),
            CategoryModel.count({ where }),
        ]);

        return {
            categories: categories.map(
                (category): CategoryEntry => ({
                    id: category.id,
                    categoryName: category.categoryName,
                    productCount: category._count.productCategories,
                })
            ),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        };
    },

    async getCategory(requestor: Requestor, categoryId: number): Promise<CategoryEntry> {
        const businessId = resolveBusinessId(requestor);
        const category = await CategoryModel.getCategoryForBusiness(categoryId, businessId);

        if (!category) {
            throw new HttpError(404, "Category not found");
        }

        return category;
    },

    async createCategory(requestor: Requestor, input: CategoryFormCreateType): Promise<CategoryEntry> {
        const businessId = resolveBusinessId(requestor);

        return CategoryModel.createCategory({
            data: { ...input, businessId },
        });
    },

    async updateCategory(
        requestor: Requestor,
        categoryId: number,
        input: CategoryFormUpdateType
    ): Promise<CategoryEntry> {
        const businessId = resolveBusinessId(requestor);
        const existing = await CategoryModel.getCategoryForBusiness(categoryId, businessId);

        if (!existing) {
            throw new HttpError(404, "Category not found");
        }

        return CategoryModel.updateCategory(categoryId, input);
    },

    async deleteCategory(requestor: Requestor, categoryId: number): Promise<void> {
        const businessId = resolveBusinessId(requestor);
        const existing = await CategoryModel.getCategoryForBusiness(categoryId, businessId);

        if (!existing) {
            throw new HttpError(404, "Category not found");
        }

        const count = await CategoryModel.countProductsForCategory(categoryId);

        if (count > 0) {
            throw new HttpError(409, `Category is used by ${count} product${count === 1 ? "" : "s"}`);
        }

        await CategoryModel.deleteCategory(categoryId);
    },
};
