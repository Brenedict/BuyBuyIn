// General Imports
import express from "express";

// Config
import prisma from "../config/prisma.config";

const router = express.Router();

// Health / sanity check (public)
router.get("/", async (_req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return res.json({ status: "ok", database: "connected" });
    } catch (error) {
        console.error("[Health] Database check failed:", error);
        return res.status(503).json({ status: "error", database: "unavailable" });
    }
});

export default router;
