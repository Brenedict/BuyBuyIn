// General Import
import express from "express";

// Controller
import controller from "../controllers/posSnapshot.controller";

const router = express.Router();

// GET
router.get("/file", controller.getPosSnapshotFile);
router.get("/", controller.getPosSnapshot);

export default router;
