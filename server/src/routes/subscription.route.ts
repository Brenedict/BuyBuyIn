// General Imports
import express from "express";

// Controllers
import controller from "../controllers/subscription.controller";

const router = express.Router();

// --------------------- GET Routes --------------------------------
router.get("/plans", controller.plansGet);
router.get("/plans/:id", controller.planGet);
router.get("/businesses", controller.businessSubscriptionsGet);
router.get("/business/:businessId", controller.businessSubscriptionGet);
router.get("/business/:businessId/latest", controller.businessLatestSubscriptionGet);

// --------------------- POST Routes -------------------------------
router.post("/plans", controller.planPost);
router.patch("/plans/:id", controller.planPatch);
router.delete("/plans/:id", controller.planDelete);
router.patch("/business/:businessId/status", controller.businessSubscriptionStatusPatch);
router.post("/subscribe", controller.subscribePost);
router.post("/renew", controller.renewPost);

export default router;