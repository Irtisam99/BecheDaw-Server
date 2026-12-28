import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as categoryService from "./category.service.ts";
import { createCategorySchema, updateCategorySchema } from "./category.validation.ts";

// Each controller does 3 things: check the data, call the service, send the answer.
// If something fails, Express sends the error to errorHandler.ts.

export const getActiveCategories: RequestHandler = async (req, res) => {
    const categories = await categoryService.getActiveCategories();
    res.json(categories);
};

export const getPopularCategories: RequestHandler = async (req, res) => {
    res.json(await categoryService.getPopularCategories());
};

export const getAllCategories: RequestHandler = async (req, res) => {
    const categories = await categoryService.getAllCategories();
    res.json(categories);
};

export const createCategory: RequestHandler = async (req, res) => {
    const data = createCategorySchema.parse(req.body);
    const category = await categoryService.createCategory(data);
    res.status(201).json(category); // 201 means "created"
};

export const updateCategory: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const data = updateCategorySchema.parse(req.body);
    const category = await categoryService.updateCategory(id, data);
    res.json(category);
};

export const deleteCategory: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    await categoryService.deleteCategory(id);
    res.json({ message: "Category deleted" });
};
