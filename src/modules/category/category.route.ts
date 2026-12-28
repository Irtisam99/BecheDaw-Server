import { Router } from "express";
import { verifyAdmin } from "../../middleware/verifyAdmin.ts";
import { verifyToken } from "../../middleware/verifyToken.ts";
import {
    createCategory,
    deleteCategory,
    getActiveCategories,
    getAllCategories,
    updateCategory,
} from "./category.controller.ts";

// app.ts adds "/categories" in front of every address here.
export const categoryRoutes = Router();

// Everyone
categoryRoutes.get("/", getActiveCategories);

// Admin only
categoryRoutes.get("/all", verifyToken, verifyAdmin, getAllCategories);
categoryRoutes.post("/", verifyToken, verifyAdmin, createCategory);
categoryRoutes.patch("/:id", verifyToken, verifyAdmin, updateCategory);
categoryRoutes.delete("/:id", verifyToken, verifyAdmin, deleteCategory);
