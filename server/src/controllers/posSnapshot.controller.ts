// General Imports
import type { Request, Response } from "express";

// BuyBuyin Shared Imports
import { RoleType } from "@buybuyin/shared/prisma/enums";
import type { User } from "@buybuyin/shared/prisma/browser";

// Middlewares
import { jwtAccessAuth } from "../middlewares/passport.middleware";
import { requireAccessLevel } from "../middlewares/authorized.middleware";

// Config
import prisma from "../config/prisma.config";

// Services
import PosSnapshotService from "../service/posSnapshot.service";

function getSnapshotScope(req: Request): { businessId: number; branchId: number } | { error: string; status: number } {
    const user = req.user as User | undefined;
    if (!user) return { error: "User is unauthorized", status: 401 };
    if (user.businessId === null || user.businessId === undefined) {
        return { error: "User has no business scope", status: 403 };
    }
    if (user.branchId === null || user.branchId === undefined) {
        return { error: "User has no branch scope", status: 403 };
    }
    return { businessId: user.businessId, branchId: user.branchId };
}

export default {
    getPosSnapshot: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        async (req: Request, res: Response) => {
            const scope = getSnapshotScope(req);
            if ("error" in scope) return res.status(scope.status).json({ error: scope.error });

            try {
                const snapshot = await PosSnapshotService.getPosSnapshotData(prisma, scope);
                return res.json(snapshot);
            } catch (error) {
                const message = error instanceof Error ? error.message : "Failed to build POS snapshot";
                if (message.includes("not found")) return res.status(404).json({ error: message });
                return res.status(500).json({ error: message });
            }
        },
    ],

    getPosSnapshotFile: [
        jwtAccessAuth,
        requireAccessLevel(RoleType.CASHIER, "minimum"),
        async (req: Request, res: Response) => {
            const scope = getSnapshotScope(req);
            if ("error" in scope) return res.status(scope.status).json({ error: scope.error });

            // Default to sqlite (real .sqlite file) with automatic fallback to SQLite-dialect .sql.
            const format = typeof req.query.format === "string" ? req.query.format.toLowerCase() : "sqlite";

            try {
                const snapshot = await PosSnapshotService.getPosSnapshotData(prisma, scope);
                const baseName = `buybuyin-pos-snapshot-branch-${scope.branchId}`;

                if (format === "json") {
                    res.setHeader("Content-Type", "application/json; charset=utf-8");
                    res.setHeader("Content-Disposition", `attachment; filename="${baseName}.json"`);
                    return res.status(200).send(JSON.stringify(snapshot, null, 2));
                }

                if (format === "sqlite" || format === "db") {
                    try {
                        const buffer = await PosSnapshotService.buildSqliteSnapshotFile(snapshot);
                        res.setHeader("Content-Type", "application/vnd.sqlite3");
                        res.setHeader("Content-Disposition", `attachment; filename="${baseName}.sqlite"`);
                        return res.status(200).send(buffer);
                    } catch (err) {
                        // Fall back to SQL if native sqlite builder is unavailable.
                        const sql = PosSnapshotService.buildSqliteSql(snapshot);
                        res.setHeader("Content-Type", "application/sql; charset=utf-8");
                        res.setHeader("Content-Disposition", `attachment; filename="${baseName}.sql"`);
                        res.setHeader("X-Snapshot-Fallback", "sqlite-builder-unavailable");
                        return res.status(200).send(sql);
                    }
                }

                // Default: SQLite-dialect SQL (portable, no native dependency).
                const sql = PosSnapshotService.buildSqliteSql(snapshot);
                res.setHeader("Content-Type", "application/sql; charset=utf-8");
                res.setHeader("Content-Disposition", `attachment; filename="${baseName}.sql"`);
                return res.status(200).send(sql);
            } catch (error) {
                const message = error instanceof Error ? error.message : "Failed to build POS snapshot file";
                if (message.includes("not found")) return res.status(404).json({ error: message });
                return res.status(500).json({ error: message });
            }
        },
    ],
};
