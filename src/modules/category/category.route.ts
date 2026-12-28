import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import {
    createCategory,
    deleteCategory,
    getActiveCategories,
    getAllCategories,
    getPopularCategories,
    updateCategory,
} from "./category.controller.ts";

// app.ts adds "/categories" in front of every address here.
export const categoryRoutes = Router();

// Everyone
categoryRoutes.get("/", getActiveCategories);
categoryRoutes.get("/popular", getPopularCategories);

// Admin only
categoryRoutes.get("/all", adminOnly, getAllCategories);
categoryRoutes.post("/", adminOnly, createCategory);
categoryRoutes.patch("/:id", adminOnly, updateCategory);
categoryRoutes.delete("/:id", adminOnly, deleteCategory);
