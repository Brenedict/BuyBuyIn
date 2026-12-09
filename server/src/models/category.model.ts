// BuyBuyin Shared Imports
import type {
    CategoryCountArgs,
    CategoryCreateArgs,
    CategoryFindManyArgs,
    CategoryUncheckedUpdateInput,
} from "@buybuyin/shared/prisma/models";

// Prisma.config
import prisma from "../config/prisma.config";

export const CATEGORY_SELECT = {
    id: true,
    categoryName: true,
} as const;

export const CATEGORY_LIST_SELECT = {
    id: true,
    categoryName: true,
    _count: { select: { productCategories: true } },
} as const;

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export default {
    CATEGORY_SELECT,
    CATEGORY_LIST_SELECT,

    async getCategoriesForBusiness(businessId: number) {
        return prisma.category.findMany({
            where: { businessId },
            orderBy: { categoryName: "asc" },
            select: CATEGORY_SELECT,
        });
    },

    async countForBusiness(businessId: number) {
        return prisma.category.count({ where: { businessId } });
    },

    async getCategoryById(id: number) {
        return prisma.category.findUnique({ where: { id }, select: CATEGORY_SELECT });
    },

    async getCategories(args?: CategoryFindManyArgs) {
        return prisma.category.findMany({ ...args, select: CATEGORY_LIST_SELECT });
    },

    async count(args?: CategoryCountArgs) {
        return prisma.category.count(args);
    },

    async getCategoryForBusiness(id: number, businessId: number) {
        return prisma.category.findFirst({ where: { id, businessId }, select: CATEGORY_SELECT });
    },

    async createCategory(args: CategoryCreateArgs) {
        return prisma.category.create({ ...args, select: CATEGORY_SELECT });
    },

    async updateCategory(id: number, data: CategoryUncheckedUpdateInput) {
        return prisma.category.update({ where: { id }, data, select: CATEGORY_SELECT });
    },

    async deleteCategory(id: number) {
        return prisma.category.delete({ where: { id }, select: CATEGORY_SELECT });
    },

    async countProductsForCategory(categoryId: number) {
        return prisma.productCategory.count({ where: { categoryId } });
    },
};
