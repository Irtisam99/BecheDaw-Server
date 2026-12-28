import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import {
    deleteReview,
    getAllReviews,
    getTestimonials,
} from "./review.controller.ts";

export const reviewRoutes = Router();

// Everyone
reviewRoutes.get("/testimonials", getTestimonials);

// Admin only
reviewRoutes.get("/all", adminOnly, getAllReviews);
reviewRoutes.delete("/:id", adminOnly, deleteReview);
