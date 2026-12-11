// General Import
import express from "express";

// Controller
import controller from "../controllers/transaction.controller";
import paymentController from "../controllers/payment.controller";

import itemController from "../controllers/transactionItem.controller";

const router = express.Router();

// Transaction items
router.get("/:transactionId/items/:itemId", itemController.getTransactionItem);
router.get("/:transactionId/items", itemController.getTransactionItems);

router.post("/payments", paymentController.createCheckout);
router.get("/payments/:transactionId", paymentController.getStatus);
router.post("/xendit/callback", paymentController.webhook);

// Transaction summary must be registered before the transaction ID route.
router.get("/summary", controller.getSummary);
router.post("/:transactionId/items", itemController.createTransactionItem);
router.patch("/:transactionId/items/:itemId", itemController.updateTransactionItem);
router.delete("/:transactionId/items/:itemId", itemController.deleteTransactionItem);

// GET
router.get("/:transactionId", controller.getTransaction);
router.get("/", controller.getTransactions);

// POST
router.post("/sync", controller.syncTransactions);
router.post("/", controller.createTransaction);

// PATCH
router.patch("/:transactionId", controller.updateTransaction);

// DELETE
router.delete("/:transactionId", controller.deleteTransaction);

export default router;