// General Import
import express from "express";

// Controller
import controller from "../controllers/dashboard.controller";

const router = express.Router();

// GET
router.get("/branch-manager", controller.getBranchManagerDashboard);
router.get("/hq-admin", controller.getHqAdminDashboard);

export default router;
