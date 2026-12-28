import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { deleteReview, getAllReviews } from "./review.controller.ts";

export const reviewRoutes = Router();

// Admin only
reviewRoutes.get("/all", adminOnly, getAllReviews);
reviewRoutes.delete("/:id", adminOnly, deleteReview);
