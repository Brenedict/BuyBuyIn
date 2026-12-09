// General Imports
import type { Request, Response } from "express";

// BuyBuyin Shared Imports
import { RoleType } from "@buybuyin/shared/prisma/enums";
import type { User } from "@buybuyin/shared/prisma/browser";
import { DashboardQuerySchema, type DashboardQueryType } from "@buybuyin/shared/schema/dashboard";

// Middlewares
import { jwtAccessAuth } from "../middlewares/passport.middleware";
import { requireAccessLevel } from "../middlewares/authorized.middleware";
import { validateSchema } from "../middlewares/zod.middleware";

// Services
import DashboardService from "../service/dashboard.service";

export default {
    getBranchManagerDashboard: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.BRANCHMANAGER, "minimum"),
        validateSchema("query", DashboardQuerySchema),
        async (req: Request, res: Response) => {
            const query = req.query as unknown as DashboardQueryType;
            const dashboard = await DashboardService.getBranchManagerDashboard(req.user as User, query);

            return res.json(dashboard);
        },
    ],

    getHqAdminDashboard: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.HQADMIN, "minimum"),
        validateSchema("query", DashboardQuerySchema),
        async (req: Request, res: Response) => {
            const query = req.query as unknown as DashboardQueryType;
            const dashboard = await DashboardService.getHqAdminDashboard(req.user as User, query);

            return res.json(dashboard);
        },
    ],
};
