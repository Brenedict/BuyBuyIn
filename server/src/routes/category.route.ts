// General Import
import express from "express";

// Controller
import controller from "../controllers/category.controller";

const router = express.Router();

// GET
router.get("/:categoryId", controller.getCategory);
router.get("/", controller.getCategories);

// POST
router.post("/", controller.createCategory);

// PATCH
router.patch("/:categoryId", controller.updateCategory);

// DELETE
router.delete("/:categoryId", controller.deleteCategory);

export default router;
