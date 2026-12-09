// General Imports
import type { Request, Response } from "express";

// BuyBuyin Shared Imports
import { RoleType } from "@buybuyin/shared/prisma/enums";
import type { User } from "@buybuyin/shared/prisma/browser";
import {
    CategoryFormCreateSchema,
    CategoryFormUpdateSchema,
    CategoryQuerySchema,
    type CategoryFormCreateType,
    type CategoryFormUpdateType,
    type CategoryQueryType,
} from "@buybuyin/shared/schema/category";

// Middlewares
import { jwtAccessAuth } from "../middlewares/passport.middleware";
import { requireAccessLevel } from "../middlewares/authorized.middleware";
import { validateSchema } from "../middlewares/zod.middleware";

// Services
import CategoryService from "../service/category.service";

export default {
    getCategories: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.HQADMIN),
        validateSchema("query", CategoryQuerySchema),
        async (req: Request, res: Response) => {
            const query = req.query as unknown as CategoryQueryType;
            const categories = await CategoryService.getCategories(req.user as User, query);

            return res.json(categories);
        },
    ],

    getCategory: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.HQADMIN),
        async (req: Request, res: Response) => {
            const { categoryId } = req.params;

            if (isNaN(Number(categoryId))) return res.status(404).json({ error: "Category not found" });

            const category = await CategoryService.getCategory(req.user as User, Number(categoryId));

            return res.json(category);
        },
    ],

    createCategory: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.HQADMIN),
        validateSchema("body", CategoryFormCreateSchema),
        async (req: Request, res: Response) => {
            const input = req.body as unknown as CategoryFormCreateType;
            const category = await CategoryService.createCategory(req.user as User, input);

            return res.status(201).json({ category, message: "Category created" });
        },
    ],

    updateCategory: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.HQADMIN),
        validateSchema("body", CategoryFormUpdateSchema),
        async (req: Request, res: Response) => {
            const input = req.body as unknown as CategoryFormUpdateType;
            const category = await CategoryService.updateCategory(
                req.user as User,
                Number(req.params.categoryId),
                input
            );

            return res.json({ category, message: "Category updated" });
        },
    ],

    deleteCategory: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.HQADMIN),
        async (req: Request, res: Response) => {
            await CategoryService.deleteCategory(req.user as User, Number(req.params.categoryId));

            return res.json({ message: "Category deleted" });
        },
    ],
};
