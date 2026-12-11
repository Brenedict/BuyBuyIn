// General Imports
import express from "express";

// Controllers
import controller from "../controllers/subscription.controller";

const router = express.Router();

// --------------------- GET Routes --------------------------------
router.get("/plans", controller.plansGet);
router.get("/plans/:id", controller.planGet);
router.get("/me", controller.meGet);
router.get("/me/payment-method", controller.paymentMethodGet);
router.get("/businesses", controller.businessSubscriptionsGet);
router.get("/business/:businessId", controller.businessSubscriptionGet);
router.get("/business/:businessId/latest", controller.businessLatestSubscriptionGet);

// --------------------- POST Routes -------------------------------
router.post("/plans", controller.planPost);
router.post("/subscribe", controller.subscribePost);
router.post("/renew", controller.renewPost);
router.post("/change-plan", controller.changePlanPost);
router.post("/me/payment-method", controller.paymentMethodPost);
router.patch("/plans/:id", controller.planPatch);
router.patch("/me/auto-renew", controller.autoRenewPatch);
router.patch("/business/:businessId/status", controller.businessSubscriptionStatusPatch);
router.delete("/plans/:id", controller.planDelete);

export default router;
